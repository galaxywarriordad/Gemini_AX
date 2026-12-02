#pragma once

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdio>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <openssl/crypto.h>
#include <openssl/evp.h>
#include <openssl/kdf.h>
#include <openssl/rand.h>
#include <string>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/sysmacros.h>
#include <vector>

namespace piccolo::ax::ai_vault {

class LockedSecretBuffer {
public:
    explicit LockedSecretBuffer(size_t cap = 4096) : buf_(cap, '\0') {
        if (!buf_.empty()) {
            mlock(buf_.data(), buf_.size());
        }
    }

    ~LockedSecretBuffer() {
        clear();
        if (!buf_.empty()) {
            munlock(buf_.data(), buf_.size());
        }
    }

    LockedSecretBuffer(const LockedSecretBuffer&) = delete;
    LockedSecretBuffer& operator=(const LockedSecretBuffer&) = delete;

    void assign(const std::string& secret) noexcept {
        clear();
        const size_t n = std::min(secret.size(), buf_.size() > 0 ? buf_.size() - 1 : 0);
        if (n > 0) {
            std::memcpy(buf_.data(), secret.data(), n);
            buf_[n] = '\0';
        }
    }

    void clear() noexcept {
        if (!buf_.empty()) {
            OPENSSL_cleanse(buf_.data(), buf_.size());
        }
    }

    std::string view() const {
        return std::string(buf_.data());
    }

private:
    std::vector<char> buf_;
};

inline std::string resolve_ltm_usb_serial(const std::string& ltm_mount) {
    namespace fs = std::filesystem;
    struct stat st {};
    if (stat(ltm_mount.c_str(), &st) == 0) {
        char sys_dev_link[128];
        std::snprintf(sys_dev_link, sizeof(sys_dev_link), "/sys/dev/block/%u:%u",
                      major(st.st_dev), minor(st.st_dev));
        std::error_code ec;
        const fs::path part_sys = fs::canonical(sys_dev_link, ec);
        if (!ec) {
            std::ifstream ser_file(part_sys.parent_path() / "device/serial");
            std::string s;
            if (std::getline(ser_file, s) && !s.empty()) {
                return s;
            }
        }
    }
    return "PICCOLO_AX_PORTABLE_DEFAULT";
}

inline bool derive_hkdf_sha256_vault_key(const std::string& ltm_mount,
                                       const std::string& salt_path,
                                       std::array<unsigned char, 32>& out_key) {
    namespace fs = std::filesystem;
    const std::string usb_serial = resolve_ltm_usb_serial(ltm_mount);
    std::array<unsigned char, 32> salt{};

    if (fs::exists(salt_path)) {
        std::ifstream sf(salt_path, std::ios::binary);
        sf.read(reinterpret_cast<char*>(salt.data()), static_cast<std::streamsize>(salt.size()));
    } else {
        fs::create_directories(fs::path(salt_path).parent_path());
        if (RAND_bytes(salt.data(), static_cast<int>(salt.size())) != 1) {
            return false;
        }
        std::ofstream sf(salt_path, std::ios::binary);
        sf.write(reinterpret_cast<const char*>(salt.data()), static_cast<std::streamsize>(salt.size()));
    }

    EVP_PKEY_CTX* pctx = EVP_PKEY_CTX_new_id(EVP_PKEY_HKDF, nullptr);
    if (!pctx) {
        return false;
    }

    constexpr const char* kInfo = "piccolo-ax-gemini-oauth-v5.68";
    size_t key_len = out_key.size();
    const bool ok = (EVP_PKEY_derive_init(pctx) == 1) &&
                    (EVP_PKEY_CTX_set_hkdf_md(pctx, EVP_sha256()) == 1) &&
                    (EVP_PKEY_CTX_set1_hkdf_salt(pctx, salt.data(), static_cast<int>(salt.size())) == 1) &&
                    (EVP_PKEY_CTX_set1_hkdf_key(pctx,
                        reinterpret_cast<const unsigned char*>(usb_serial.data()),
                        static_cast<int>(usb_serial.size())) == 1) &&
                    (EVP_PKEY_CTX_add1_hkdf_info(pctx,
                        reinterpret_cast<const unsigned char*>(kInfo),
                        static_cast<int>(std::strlen(kInfo))) == 1) &&
                    (EVP_PKEY_derive(pctx, out_key.data(), &key_len) == 1);

    EVP_PKEY_CTX_free(pctx);
    return ok && (key_len == out_key.size());
}

} // namespace piccolo::ax::ai_vault
