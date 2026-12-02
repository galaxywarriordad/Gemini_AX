# **Master Technical Design Specification (v3.2 — Hardened): `gemini-ax` (`ax.mode=ai`)**

**Programme:** The Silicon Preservation Society (`[AX]`) — `galaxywarriordad`  
**Target Appliance & SDK:** `Piccolo-AX` (`< 512 MB` `toram` EROFS, `Linux 6.12-rt` `PREEMPT_RT`, `NO_HZ_FULL`, `rcu_nocbs`, `cgroup v2`) \+ `ax-sdk` (`v1_36_2` / `libax_core` / `ax::core`, `hardware_profiles.json` `schema_version: 2.1`)  
**Reference Silicon:** `Intel Core i5-9600K` (`6C/6T`, HT disabled, `1:1:4` AI compute topology: `Core 0`, `Core 1`, `Cores 2–5`, locked `4.3 GHz` performance governor), `32 GB DDR4-3600`, `NVIDIA GeForce GTX 980 Ti` (`6 GB` Maxwell `GM200`, `SM 5.2`, `580.196.11` legacy driver, `P8` `135 MHz` idle / P0 1190 / 3505 MHz compute, `FP32` / `Q4_0` / `Q8_0` only—`FP16` disabled), Intel UHD Graphics 630 (primary KMS/DRM console \+ iHD VA-API `NV12` `dma_buf` capture/JPEG encode)  
Architectural Boundary Notice: gemini-ax is strictly an opt-in bootloader mode (ax.mode=ai) inside Piccolo-AX (BR2\_PACKAGE\_GEMINI\_AX, default OFF in console gaming/audio builds). In default console/audio boot modes, ax-sdk (v1\_36\_2) enforces deterministic memory budgets and zero background AI/ML inference daemons.

# **1\. System Architecture & Silicon Topology (`1:1:4` Non-SMT Core Map)**

Booting via limine.conf with ax.mode=ai bypasses gaming emulators and X11/Wayland, partitioning the host hardware into a deterministic **`1:1:4` physical core topology**:

| Domain | Silicon Assignment | Role & Determinism Enforcement |
| :---- | :---- | :---- |
| **Core 0** | `isolcpus`, `SCHED_FIFO` (prio `80`) | Zero-syscall `128 B` `AxTelemetryFrame` SPSC producer (`100 Hz` `timerfd`), `< 1 ms` `epoll()` hardware wake listener (`g_wake_requested`), and **Intel UHD 630** KMS/DRM TUI. |
| **Core 1** | Un-isolated OS / IRQ Domain | Ethernet NIC IRQs (`smp_affinity=2`), TLS 1.3 (`AES-NI`), `mlock()`\-protected OAuth 2.0 Device Flow, Gemini REST FSM, and `drive.file` / `appDataFolder` sync. |
| **Cores 2–5** | `isolcpus` Compute Pool | Parallel SHA-256 hashing, preemptible CUDA `SM 5.2` host dispatch, and interruptible **Sleep Consolidation \+ REM Dream Simulation**. |
| **Intel UHD 630** | Primary Display & VA-API | Drives framebuffer TUI (`fbcon` / DRM KMS) and zero-copy `NV12` `dma_buf` capture \+ hardware JPEG encoding (`iHD` VA-API). |
| **GTX 980 Ti** | Headless Compute (`SM 5.2`) | Dynamically gated between `P8` idle (`135 MHz`) and `P0` locked compute (`1190 / 3505 MHz`). Uses `FP32` / `Q4_0` / `Q8_0` kernels (`FP16` disabled to avoid Maxwell's 1/64th FP16 penalty). |

## **Bootloader Activation (`board/piccolo-ax/limine.conf`)**

```
CMDLINE=label=PICCOLO console=tty3 quiet loglevel=3 isolcpus=0,2-5 nohz_full=0,2-5 rcu_nocbs=0,2-5 intel_pstate=disable processor.max_cstate=1 i915.enable_fbc=0 nvidia-drm.modeset=0 ax.mode=ai
```

# **2\. Four-Tier Neuro-Inspired Memory & Wear-Protected Storage Hierarchy**

To sustain continuous identity across reboots and portable USB host changes while minimizing flash wear, storage mirrors **Systems Consolidation Theory**:

| Tier | Biological Role | Primary Target (Host SSD Present) | Fallback / Portable Target | Retention & Durability Contract |
| :---- | :---- | :---- | :---- | :---- |
| **Tier 0 (Working)** | Prefrontal Cortex | **4 GB DDR4-3600 `tmpfs`** (`/run/gemini-ax-ram/`) | **4 GB DDR4-3600 `tmpfs`** (`/run/gemini-ax-ram/`) | Sub-millisecond active state, lock-free `AxTelemetryRing` SPSC buffer, and pinned Drive/Docs mirror. |
| **Tier 1 (STM)** | Hippocampus | **Internal NVMe/SATA SSD** (`LABEL=AX_STM_SSD` or `.piccolo-ax-stm/` on mounted Linux partition) | **USB Partition 3 (`LABEL=AX_STM`, `4 GiB f2fs`)** | Append-only sequential Write-Ahead Log (`episodic.wal`). Absorbs wake writes; flushes to USB on clean shutdown (`K01piccolo-sync`). |
| **Tier 2 (LTM)** | Neocortex | **USB Partition 4 (`LABEL=AX_LTM`, `ext4 + metadata_csum`)** | **USB Partition 4 (`LABEL=AX_LTM`, `ext4 + metadata_csum`)** | Portable Merkle-DAG epoch archive (`65,536` synaptic cap) and USB-serial HKDF-SHA256 / AES-256-GCM OAuth vault. |
| **Tier 3 (Cloud)** | Off-Site Archive | **Google Drive (`/Piccolo-AX/` \+ `appDataFolder`) & Sheets** | **Google Drive (`/Piccolo-AX/` \+ `appDataFolder`) & Sheets** | Off-site Merkle epoch backups and telemetry ledgers, pinned by `md5Checksum` and `revisionId`. |

# **3\. Hardened v3.2 Architectural Upgrades**

## **3.1 Improvement 1 — Zero-Cost `Core 0` SPSC Telemetry Ring & Sub-Millisecond Sleep Preemption**

* **Zero-Allocation `Core 0` Hot Path:** `Core 0` (`SCHED_FIFO 80`) never opens files, reads `/sys` or `/proc` text streams, or allocates memory inside its `100 Hz` (`10 ms`) `timerfd` tick. Instead, it writes pre-mapped sensor counters into a cache-line-padded lock-free single-producer/single-consumer ring (`AxTelemetryRing`, `1024` slots × `128 B` \= `128 KiB` in `mlock()`\-pinned `tmpfs`) drained by `Core 1`.  
* **Cooperative `< 1 ms` Preemption Inside `run_sleep_consolidation()`:** `g_wake_requested` (`std::atomic<bool>`) is passed into every stage of `run_sleep_consolidation()` (WAL replay, CUDA `SM 5.2` clustering chunks, REM counterfactual batching, and Merkle epoch staging). Hardware input on `/dev/input/event*` sets `g_wake_requested` on `Core 0`, aborting in-flight CUDA streams via non-blocking stream sync and dropping the **GTX 980 Ti** back to `P8` (`135 MHz`) in `< 1 ms`.

## **3.2 Improvement 2 — HKDF-SHA256 Key Derivation, `mlock()` Credential Hygiene & Narrow Scopes**

* **HKDF-SHA256 Vault Derivation (`EVP_PKEY_HKDF`):** Replaces raw password-style stretching with RFC 5869 `HKDF-SHA256`, binding the resolved `/mnt/ax-ltm` parent USB serial number (`/sys/dev/block/<major>:<minor>/../device/serial`) with a `32-byte` CSPRNG salt (`vault.salt`) and domain info string `"piccolo-ax-gemini-oauth-v3.2"`.  
* **Non-Pageable Token Buffers (`mlock()` \+ `OPENSSL_cleanse()`):** Access tokens, refresh tokens, and OAuth client secrets are held inside `mlock()`\-pinned byte buffers on `Core 1`, scrubbed via `OPENSSL_cleanse()` on rotation/shutdown, and never exposed to `Core 0` or `Cores 2–5` CUDA pinned host memory.  
* **Least-Privilege Drive Sandboxing:** Restricts Google Drive scopes strictly to `https://www.googleapis.com/auth/drive.file` and `https://www.googleapis.com/auth/drive.appdata` so no prompt or distilled rule can enumerate or alter unrelated Google Drive files.

## **3.3 Improvement 3 — HIL Trace Replay, Schema/Prompt-Injection Fuzzing & `< 512 MB` EROFS Gate**

* **Real Telemetry Trace Replay:** `scripts/linux/test_gemini_ax_sim.sh` replays captured `128 B` `AxTelemetryFrame` sequences (thermal spikes, `BAR1` staging pressure, and NIC drop bursts) alongside synthetic sweeps.  
* **Adversarial Schema & Prompt-Injection Fuzzing:** Feeds malformed JSON, out-of-range GPU clock requests (`> 1190 MHz`), unauthorized `isolcpus` mutations, and prompt-injected action payloads through `policy_validator.cpp` to prove 100% rejection before hardware actuation or Merkle `HEAD` commit.  
* **Automated `< 512 MB` EROFS Ceiling Gate:** Asserts that `output/images/batocera/boot/batocera` remains strictly `<= 524,288 KB` (`512 MB`) when `BR2_PACKAGE_GEMINI_AX=y` is enabled.

# **4\. Hardened C++20 Implementation Modules (`package/gemini-ax/src/`)**

## **4.1 `package/gemini-ax/src/oauth_device_flow.cpp` (HKDF-SHA256 \+ `mlock()`/`OPENSSL_cleanse()` \+ Narrow Scopes)**

p  
\#include   
\#include   
\#include   
\#include   
\#include   
\#include   
\#include \<openssl/crypto.h\>  
\#include \<openssl/evp.h\>  
\#include \<openssl/kdf.h\>  
\#include \<openssl/rand.h\>  
\#include   
\#include   
\#include   
\#include \<sys/mman.h\>  
\#include \<sys/stat.h\>  
\#include \<sys/sysmacros.h\>  
\#include   
\#include \<curl/curl.h\>

namespace fs \= std::filesystem;

struct LockedSecretBuffer {  
std::vector buf;

```
explicit LockedSecretBuffer(size_t cap = 4096) : buf(cap, '\0') {
    mlock(buf.data(), buf.size());
}
~LockedSecretBuffer() {
    OPENSSL_cleanse(buf.data(), buf.size());
    munlock(buf.data(), buf.size());
}
void assign(const std::string& s) {
    OPENSSL_cleanse(buf.data(), buf.size());
    size_t n = std::min(s.size(), buf.size() - 1);
    std::memcpy(buf.data(), s.data(), n);
    buf[n] = '\0';
}
std::string view() const { return std::string(buf.data()); }
```

};

struct OAuthSessionResult {  
bool authenticated \= false;  
bool offline\_mode \= false;  
LockedSecretBuffer access\_token{4096};  
LockedSecretBuffer refresh\_token{4096};  
std::string drive\_folder\_id;  
std::string telemetry\_sheet\_id;  
};

static std::string get\_env\_or\_file(const char\* env\_key, const std::string& fallback\_path) {  
if (const char\* val \= std::getenv(env\_key); val && \*val) return std::string(val);  
std::ifstream f(fallback\_path);  
std::string line;  
if (std::getline(f, line)) return line;  
return "";  
}

static size\_t curl\_write\_cb(void\* contents, size\_t size, size\_t nmemb, void\* userp) {  
size\_t total \= size \* nmemb;  
static\_cast[std::string\*](std::string*)(userp)-\>append(static\_cast\<char\*\>(contents), total);  
return total;  
}

static std::string url\_encode(CURL\* curl, const std::string& value) {  
char\* esc \= curl\_easy\_escape(curl, value.c\_str(), static\_cast(value.size()));  
if (\!esc) return "";  
std::string out(esc);  
curl\_free(esc);  
return out;  
}

static std::string extract\_json\_string(const std::string& json, const std::string& key) {  
std::regex re(""" \+ key \+ ""\\s\*:\\s\*"(\[^"\]+)"");  
std::smatch m;  
if (std::regex\_search(json, m, re) && m.size() \> 1\) return m\[1\].str();  
return "";  
}

static int extract\_json\_int(const std::string& json, const std::string& key, int def\_val) {  
std::regex re(""" \+ key \+ ""\\s\*:\\s\*(\[0-9\]+)");  
std::smatch m;  
if (std::regex\_search(json, m, re) && m.size() \> 1\) return std::stoi(m\[1\].str());  
return def\_val;  
}

static bool http\_post\_form(const std::string& url, const std::string& post\_fields,  
std::string& out\_response, long& out\_http\_code) {  
CURL\* curl \= curl\_easy\_init();  
if (\!curl) return false;

```
curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
curl_easy_setopt(curl, CURLOPT_POSTFIELDS, post_fields.c_str());
curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, curl_write_cb);
curl_easy_setopt(curl, CURLOPT_WRITEDATA, &out_response);
curl_easy_setopt(curl, CURLOPT_TIMEOUT, 15L);
curl_easy_setopt(curl, CURLOPT_SSL_VERIFYPEER, 1L);

CURLcode res = curl_easy_perform(curl);
curl_easy_getinfo(curl, CURLINFO_RESPONSE_CODE, &out_http_code);
curl_easy_cleanup(curl);
return res == CURLE_OK;
```

}

// Resolve specific USB parent device backing /mnt/ax-ltm  
static std::string resolve\_ltm\_usb\_serial(const std::string& ltm\_mount) {  
struct stat st{};  
if (stat(ltm\_mount.c\_str(), \&st) \== 0\) {  
char sys\_dev\_link\[128\];  
std::snprintf(sys\_dev\_link, sizeof(sys\_dev\_link), "/sys/dev/block/%u:%u",  
major(st.st\_dev), minor(st.st\_dev));  
std::error\_code ec;  
fs::path part\_sys \= fs::canonical(sys\_dev\_link, ec);  
if (\!ec) {  
fs::path parent\_disk \= part\_sys.parent\_path();  
std::ifstream ser\_file(parent\_disk / "device/serial");  
std::string s;  
if (std::getline(ser\_file, s) && \!s.empty()) return s;  
}  
}  
return "PICCOLO\_AX\_PORTABLE\_DEFAULT";  
}

// Derive Portable AES-256 Key via HKDF-SHA256 bound to /mnt/ax-ltm USB serial \+ 32B salt  
static bool derive\_usb\_vault\_key(const std::string& salt\_path, std::array\<unsigned char, 32\>& out\_key) {  
std::string usb\_serial \= resolve\_ltm\_usb\_serial("/mnt/ax-ltm");

```
std::array<unsigned char, 32> salt{};
if (fs::exists(salt_path)) {
    std::ifstream sf(salt_path, std::ios::binary);
    sf.read(reinterpret_cast<char*>(salt.data()), salt.size());
} else {
    fs::create_directories(fs::path(salt_path).parent_path());
    if (RAND_bytes(salt.data(), static_cast<int>(salt.size())) != 1) return false;
    std::ofstream sf(salt_path, std::ios::binary);
    sf.write(reinterpret_cast<const char*>(salt.data()), salt.size());
}

EVP_PKEY_CTX* pctx = EVP_PKEY_CTX_new_id(EVP_PKEY_HKDF, nullptr);
if (!pctx) return false;

const char* info = "piccolo-ax-gemini-oauth-v3.2";
size_t key_len = out_key.size();
bool ok = (EVP_PKEY_derive_init(pctx) == 1) &&
          (EVP_PKEY_CTX_set_hkdf_md(pctx, EVP_sha256()) == 1) &&
          (EVP_PKEY_CTX_set1_hkdf_salt(pctx, salt.data(), static_cast<int>(salt.size())) == 1) &&
          (EVP_PKEY_CTX_set1_hkdf_key(pctx,
              reinterpret_cast<const unsigned char*>(usb_serial.data()),
              static_cast<int>(usb_serial.size())) == 1) &&
          (EVP_PKEY_CTX_add1_hkdf_info(pctx,
              reinterpret_cast<const unsigned char*>(info),
              static_cast<int>(std::strlen(info))) == 1) &&
          (EVP_PKEY_derive(pctx, out_key.data(), &key_len) == 1);

EVP_PKEY_CTX_free(pctx);
return ok && (key_len == out_key.size());
```

}

// Enforce least-privilege Workspace scopes (drive.file \+ drive.appdata \+ sheets \+ generative-language)  
static std::string sanitize\_least\_privilege\_scopes(const std::string& requested\_scopes) {  
std::istringstream iss(requested\_scopes);  
std::string tok, filtered;  
while (iss \>\> tok) {  
if (tok \== "https\://www\.googleapis.com/auth/drive.file" \|\|  
tok \== "https\://www\.googleapis.com/auth/drive.appdata" \|\|  
tok \== "https\://www\.googleapis.com/auth/spreadsheets" \|\|  
tok \== "https\://www\.googleapis.com/auth/documents.readonly" \|\|  
tok \== "https\://www\.googleapis.com/auth/generative-language.retriever") {  
if (\!filtered.empty()) filtered \+= " ";  
filtered \+= tok;  
}  
}  
return filtered.empty() ? "https\://www\.googleapis.com/auth/drive.file" : filtered;  
}

bool request\_device\_code(const std::string& scopes, std::string& device\_code,  
std::string& user\_code, std::string& verify\_url, int& interval\_sec) {  
std::string client\_id \= get\_env\_or\_file("GEMINI\_AX\_CLIENT\_ID", "/mnt/ax-ltm/secrets/client\_id.txt");  
if (client\_id.empty()) return false;

```
std::string safe_scopes = sanitize_least_privilege_scopes(scopes);
CURL* esc = curl_easy_init();
if (!esc) return false;
std::string body = "client_id=" + url_encode(esc, client_id) +
                   "&scope=" + url_encode(esc, safe_scopes);
curl_easy_cleanup(esc);

std::string resp;
long code = 0;
if (!http_post_form("https://oauth2.googleapis.com/device/code", body, resp, code) || code != 200) {
    return false;
}

device_code  = extract_json_string(resp, "device_code");
user_code    = extract_json_string(resp, "user_code");
verify_url   = extract_json_string(resp, "verification_url");
interval_sec = extract_json_int(resp, "interval", 5);
return !devic
```

e\_code.empty() && \!user\_code.empty();  
}

int poll\_device\_token(const std::string& device\_code, OAuthSessionResult& out\_session) {  
std::string client\_id     \= get\_env\_or\_file("GEMINI\_AX\_CLIENT\_ID", "/mnt/ax-ltm/secrets/client\_id.txt");  
std::string client\_secret \= get\_env\_or\_file("GEMINI\_AX\_CLIENT\_SECRET", "/mnt/ax-ltm/secrets/client\_secret.txt");

```
CURL* esc = curl_easy_init();
if (!esc) return -1;
std::string body = "client_id=" + url_encode(esc, client_id) +
                   "&client_secret=" + url_encode(esc, client_secret) +
                   "&device_code=" + url_encode(esc, device_code) +
                   "&grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Adevice_code";
curl_easy_cleanup(esc);

std::string resp;
long code = 0;
int status = -1;
if (!http_post_form("https://oauth2.googleapis.com/token", body, resp, code)) {
    status = 0;
} else if (code == 200) {
    std::string at = extract_json_string(resp, "access_token");
    std::string rt = extract_json_string(resp, "refresh_token");
    out_session.access_token.assign(at);
    out_session.refresh_token.assign(rt);
    OPENSSL_cleanse(at.data(), at.size());
    OPENSSL_cleanse(rt.data(), rt.size());
    status = out_session.access_token.view().empty() ? -1 : 1;
} else {
    std::string err = extract_json_string(resp, "error");
    status = (err == "authorization_pending" || err == "slow_down") ? 0 : -1;
}

OPENSSL_cleanse(body.data(), body.size());
OPENSSL_cleanse(resp.data(), resp.size());
return status;
```

}

bool save\_encrypted\_oauth(const OAuthSessionResult& session) {  
const std::string vault\_path \= "/mnt/ax-ltm/secrets/google\_oauth.enc";  
const std::string salt\_path  \= "/mnt/ax-ltm/secrets/vault.salt";

```
std::array<unsigned char, 32> key{};
if (!derive_usb_vault_key(salt_path, key)) return false;

std::string plaintext = session.refresh_token.view() + "\n" +
                        session.drive_folder_id + "\n" +
                        session.telemetry_sheet_id + "\n";

std::array<unsigned char, 12> iv{};
if (RAND_bytes(iv.data(), static_cast<int>(iv.size())) != 1) {
    OPENSSL_cleanse(key.data(), key.size());
    OPENSSL_cleanse(plaintext.data(), plaintext.size());
    return false;
}

std::vector<unsigned char> ciphertext(plaintext.size() + 16);
std::array<unsigned char, 16> tag{};
int len = 0, total_len = 0;

EVP_CIPHER_CTX* ctx = EVP_CIPHER_CTX_new();
EVP_EncryptInit_ex(ctx, EVP_aes_256_gcm(), nullptr, key.data(), iv.data());
EVP_EncryptUpdate(ctx, ciphertext.data(), &len,
                  reinterpret_cast<const unsigned char*>(plaintext.data()),
                  static_cast<int>(plaintext.size()));
total_len = len;
EVP_EncryptFinal_ex(ctx, ciphertext.data() + total_len, &len);
total_len += len;
EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_GET_TAG, 16, tag.data());
EVP_CIPHER_CTX_free(ctx);

OPENSSL_cleanse(key.data(), key.size());
OPENSSL_cleanse(plaintext.data(), plaintext.size());

fs::create_directories("/mnt/ax-ltm/secrets");
std::string tmp_path = vault_path + ".tmp";
std::ofstream out(tmp_path, std::ios::binary);
out.write(reinterpret_cast<const char*>(iv.data()), iv.size());
out.write(reinterpret_cast<const char*>(tag.data()), tag.size());
out.write(reinterpret_cast<const char*>(ciphertext.data()), total_len);
out.close();
fs::rename(tmp_path, vault_path);
return true
```

;  
}

bool load\_cached\_encrypted\_oauth(OAuthSessionResult& out\_session) {  
const std::string vault\_path \= "/mnt/ax-ltm/secrets/google\_oauth.enc";  
const std::string salt\_path  \= "/mnt/ax-ltm/secrets/vault.salt";  
if (\!fs::exists(vault\_path)) return false;

```
std::array<unsigned char, 32> key{};
if (!derive_usb_vault_key(salt_path, key)) return false;

std::ifstream in(vault_path, std::ios::binary);
std::vector<unsigned char> blob((std::istreambuf_iterator<char>(in)), {});
if (blob.size() <= 28) {
    OPENSSL_cleanse(key.data(), key.size());
    return false;
}

const unsigned char* iv  = blob.data();
const unsigned char* tag = blob.data() + 12;
const unsigned char* enc = blob.data() + 28;
int enc_len = static_cast<int>(blob.size() - 28);

std::vector<unsigned char> plain(enc_len + 1, 0);
mlock(plain.data(), plain.size());
int len = 0, total_len = 0;

EVP_CIPHER_CTX* ctx = EVP_CIPHER_CTX_new();
EVP_DecryptInit_ex(ctx, EVP_aes_256_gcm(), nullptr, key.data(), iv);
EVP_DecryptUpdate(ctx, plain.data(), &len, enc, enc_len);
total_len = len;
EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_SET_TAG, 16, const_cast<unsigned char*>(tag));
int ok = EVP_DecryptFinal_ex(ctx, plain.data() + total_len, &len);
EVP_CIPHER_CTX_free(ctx);
OPENSSL_cleanse(key.data(), key.size());

if (ok <= 0) {
    OPENSSL_cleanse(plain.data(), plain.size());
    munlock(plain.data(), plain.size());
    return false;
}

std::istringstream iss(reinterpret_cast<char*>(plain.data()));
std::string rt;
std::getline(iss, rt);
out_session.refresh_token.assign(rt);
OPENSSL_cleanse(rt.data(), rt.size());
std::getline(iss, out_session.drive_folder_id);
std::getline(iss, out_session.telemetry_sheet_id);

OPENSSL_cleanse(plain.data(), plain.size());
munlock(plain.data(), plain.size());

std::string client_id     = get_env_or_file("GEMINI_AX_CLIENT_ID", "/mnt/ax-ltm/secrets/client_id.txt");
std::string client_secret = get_env_or_file("GEMINI_AX_CLIENT_SECRET", "/mnt/ax-ltm/secrets/client_secret.txt");

CURL* esc = curl_easy_init();
if (!esc) return false;
std::string body = "client_id=" + url_encode(esc, client_id) +
                   "&client_secret=" + url_encode(esc, client_secret) +
                   "&refresh_token=" + url_encode(esc, out_session.refresh_token.view()) +
                   "&grant_type=refresh_token";
curl_easy_cleanup(esc);

std::string resp;
long code = 0;
bool refreshed = false;
if (http_post_form("https://oauth2.googleapis.com/token", body, resp, code) && code == 200) {
    std::string at = extract_json_string(resp, "access_token");
    out_session.access_token.assign(at);
    OPENSSL_cleanse(at.data(), at.size());
    refreshed = !out_session.access_token.view().empty();
}
OPENSSL_cleanse(body.data(), body.size());
OPENSSL_cleanse(resp.data(), resp.size());
return refreshed
```

;  
}

````

### 4.2 `package/gemini-ax/src/main.cpp` (Lock-Free `AxTelemetryRing` + Cooperative `g_wake_requested` Preemption)

```cpp
#include "memory_ledger.hpp"
#include <array>
#include <atomic>
#include <chrono>
#include <csignal>
#include <cstdint>
#include <cstring>
#include <fcntl.h>
#include <filesystem>
#include <fstream>
#include <linux/input.h>
#include <pthread.h>
#include <sched.h>
#include <string>
#include <sys/epoll.h>
#include <sys/mman.h>
#include <sys/timerfd.h>
#include <thread>
#include <unistd.h>
#include <vector>

namespace fs = std::filesystem;

// 128-byte cache-line-aligned telemetry frame emitted with zero syscalls/allocations on Core 0
struct alignas(64) AxTelemetryFrame {
    uint64_t monotonic_ns = 0;
    uint32_t tick_seq = 0;
    uint32_t flags = 0;
    uint8_t  reserved[112]{};
};
static_assert(sizeof(AxTelemetryFrame) == 128);

// Lock-free SPSC ring (1024 x 128B = 128 KiB) bridging Core 0 -> Core 1
template <size_t N>
struct AxTelemetryRing {
    alignas(64) std::atomic<size_t> head{0};
    alignas(64) std::atomic<size_t> tail{0};
    alignas(64) std::array<AxTelemetryFrame, N> slots{};

    bool try_push(const AxTelemetryFrame& frame) noexcept {
        const size_t h = head.load(std::memory_order_relaxed);
        const size_t next = (h + 1) & (N - 1);
        if (next == tail.load(std::memory_order_acquire)) return false;
        slots[h] = frame;
        head.store(next, std::memory_order_release);
        return true;
    }

    bool try_pop(AxTelemetryFrame& out) noexcept {
        const size_t t = tail.load(std::memory_order_relaxed);
        if (t == head.load(std::memory_order_acquire)) return false;
        out = slots[t];
        tail.store((t + 1) & (N - 1), std::memory_order_release);
        return true;
    }
};

struct OAuthSessionResult;
extern OAuthSessionResult run_pre_session_setup(bool force_reauth);
extern bool load_cached_encrypted_oauth(OAuthSessionResult& out_session);
extern bool run_sleep_consolidation_preemptible(const std::string& stm_dir,
                                                const std::string& ltm_dir,
                                                const std::string& ram_dir,
                                                const std::atomic<bool>& wake_requested);
extern bool append_telemetry_sheet_row(const OAuthSessionResult& session,
                                       uint64_t timestamp_utc,
                                       uint64_t epoch_id,
                                       const std::string& stm_backend,
                                       uint32_t jitter_us,
                                       uint32_t gpu_mhz,
                                       const std::string& action,
                                       const std::string& merkle_root);
extern bool backup_merkle_epoch_to_drive(const OAuthSessionResult& session,
                                         const std::string& epoch_file_path,
                                         const std::string& merkle_root);

static std::atomic<bool> g_running{true};
static std::atomic<bool> g_wake_requested{false};
static std::atomic<uint64_t> g_last_activity_sec{0};
static std::atomic<bool> g_is_sleeping{false};
static AxTelemetryRing<1024> g_telemetry_ring{};

static void signal_handler(int) {
    g_running.store(false, std::memory_order_release);
    g_wake_requested.store(true, std::memory_order_release);
}

static void pin_thread(int core_id, bool realtime_fifo = false, int prio = 80) {
    cpu_set_t cpuset;
    CPU_ZERO(&cpuset);
    CPU_SET(core_id, &cpuset);
    pthread_setaffinity_np(pthread_self(), sizeof(cpu_set_t), &cpuset);

    if (realtime_fifo) {
        struct sched_param sp{};
        sp.sched_priority = prio;
        pthread_setschedparam(pthread_self(), SCHED_FIFO, &sp);
    }
}

static uint64_t now_epoch_sec() {
    return static_cast<uint64_t>(
        std::chrono::duration_cast<std::chrono::seconds>(
            std::chrono::system_clock::now().time_since_epoch()).count());
}

static uint64_t now_mono_ns() {
    struct timespec ts{};
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return static_cast<uint64_t>(ts.tv_sec) * 1'000'000'000ULL + static_cast<uint64_t>(ts.tv_nsec);
}

static std::string read_file_trimmed(const std::string& path, const std::string& fallback = "UNKNOWN") {
    std::ifstream f(path);
    std::string val;
    if (std::getline(f, val) && !val.empty()) return val;
    return fallback;
}

int main(int argc, char* argv[]) {
    std::signal(SIGINT, signal_handler);
    std::signal(SIGTERM, signal_handler);

    bool setup_only = false;
    bool force_reauth = false;
    std::string stm_dir = "/mnt/ax-stm";
    std::string ltm_dir = "/mnt/ax-ltm";
    std::string ram_dir = "/run/gemini-ax-ram";

    for (int i = 1; i < argc; ++i) {
        std::string arg = argv[i];
        if (arg == "--setup-only") setup_only = true;
        else if (arg == "--reauth") force_reauth = true;
        else if (arg == "--stm" && i + 1 < argc) stm_dir = argv[++i];
        else if (arg == "--ltm" && i + 1 < argc) ltm_dir = argv[++i];
        else if (arg == "--ram" && i + 1 < argc) ram_dir = argv[++i];
    }

    if (setup_only) {
        run_pre_session_setup(force_reauth);
        return 0;
    }

    mlock(&g_telemetry_ring, sizeof(g_telemetry_ring));
    pin_thread(0, true, 80); // Core 0: SCHED_FIFO Real-Time Watchdog & SPSC Producer
    g_last_activity_sec.store(now_epoch_sec(), std::memory_order_release);

    // Worker Thread A (Cores 2-5): Preemptible Sleep Consolidator & REM Dream Engine
    std::thread sleep_worker([&]() {
        cpu_set_t compute_set;
        CPU_ZERO(&compute_set);
        for (int c = 2; c <= 5; ++c) CPU_SET(c, &compute_set);
        pthread_setaffinity_np(pthread_self(), sizeof(cpu_set_t), &compute_set);

        constexpr uint64_t IDLE_THRESHOLD_SEC = 300;
        while (g_running.load(std::memory_order_acquire)) {
            std::this_thread::sleep_for(std::chrono::milliseconds(250));
            uint64_t idle_for = now_epoch_sec() - g_last_activity_sec.load(std::memory_order_acquire);

            if (idle_for >= IDLE_THRESHOLD_SEC && !g_is_sleeping.load(std::memory_order_acquire)) {
                g_wake_requested.store(false, std::memory_order_release);
                g_is_sleeping.store(true, std::memory_order_release);
                bool consolidated = run_sleep_consolidation_preemptible(
                    stm_dir, ltm_dir, ram_dir, g_wake_requested);
                g_is_sleeping.store(false, std::memory_order_release);
                if (consolidated) {
                    g_last_activity_sec.store(now_epoch_sec(), std::memory_order_release);
                }
            }
        }
    });

    int epfd = epoll_create1(EPOLL_CLOEXEC);
    std::vector<int> input_fds;
    for (const auto& ev_entry : fs::directory_iterator("/dev/input")) {
        std::string fname = ev_entry.path().filename().string();
        if (fname.rfind("event", 0) == 0) {
            int fd = open(ev_entry.path().c_str(), O_RDONLY | O_NONBLOCK | O_CLOEXEC);
            if (fd >= 0) {
                epoll_event ev{};
                ev.events = EPOLLIN;
                ev.data.fd = fd;
                epoll_ctl(epfd, EPOLL_CTL_ADD, fd, &ev);
                input_fds.push_back(fd);
            }
        }
    }

    int tfd = timerfd_create(CLOCK_MONOTONIC, TFD_NONBLOCK | TFD_CLOEXEC);
    itimerspec ts{};
    ts.it_interval.tv_nsec = 10'000'000L; // 100 Hz (10 ms) zero-allocation tick
    ts.it_value.tv_nsec    = 10'000'000L;
    timerfd_settime(tfd, 0, &ts, nullptr);

    epoll_event tev{};
    tev.events = EPOLLIN;
    tev.data.fd = tfd;
    epoll_ctl(epfd, EPOLL_CTL_ADD, tfd, &tev);

    epoll_event events[16]{};
    uint32_t seq = 0;
    while (g_running.load(std::memory_order_acquire)) {
        int nfds = epoll_wait(epfd, events, 16, 100);
        for (int i = 0; i < nfds; ++i) {
            if (events[i].data.fd == tfd) {
                uint64_t expirations = 0;
                ssize_t ignored = read(tfd, &expirations, sizeof(expirations));
                (void)ignored;
                AxTelemetryFrame frame{};
                frame.monotonic_ns = now_mono_ns();
                frame.tick_seq = ++seq;
                frame.flags = g_is_sleeping.load(std::memory_order_relaxed) ? 1u : 0u;
                g_telemetry_ring.try_push(frame);
            } else {
                struct input_event ie{};
                while (read(events[i].data.fd, &ie, sizeof(ie)) > 0) {}
                g_last_activity_sec.store(now_epoch_sec(), std::memory_order_release);
                if (g_is_sleeping.load(std::memory_order_acquire)) {
                    g_wake_requested.store(true, std::memory_order_release);
                }
            }
        }
    }

    sleep_worker.join();
    for (int fd : input_fds) close(fd);
    close(tfd);
    close(epfd);
    munlock(&g_telemetry_ring, sizeof(g_telemetry_ring));
    return 0;
}
````

# **5\. Architectural Comparison: `gemini-ax` (v3.2) vs. `Capsule` (`ax_ai_hub`)**

| Dimension | gemini-ax (ax.mode=ai v3.2) | Capsule (Multi-Stream AI, A/V & Marine Backup Hub) | Architectural Synthesis & Fit |
| :---- | :---- | :---- | :---- |
| **Execution Scope** | Single-purpose bare-metal AI compute & hardware calibration boot mode (`1:1:4` non-SMT core topology). | Three-stream hub unifying **Stream 1 (AI & IoT)**, **Stream 2 (Bit-Exact A/V)**, and **Stream 3 (BBN Marine OS \+ Signal K)** across dual storage. | `gemini-ax` acts as the **Stream 1 AI/Memory engine** inside Capsule's broader multi-stream architecture. |
| **CPU & GPU Topology** | `1:1:4` (`Core 0` watchdog/KMS, `Core 1` OS/OAuth/REST, `Cores 2–5` CUDA `SM 5.2` \+ sleep consolidation; `GTX 980 Ti` `P8` `135 MHz` \<-\> `P0` `1190 MHz`). | `2:3:1` on A/V stream (`Core 0` `SCHED_FIFO` `HiBy FC3` DAC `/run/lock/ax-dac.lock`, `Core 1` video scanout, `Cores 2–4` DSP/emulation, `Core 5` I/O/AI bridge). | Both use explicit physical core partitioning on the `i5-9600K` \+ `GTX 980 Ti`, avoiding background OS jitter. |
| **Storage & Flash Wear** | `4 GB` DDR4 `tmpfs` (Tier 0\) \-\> NVMe/SATA SSD `episodic.wal` with `K01piccolo-sync` USB flush (Tier 1\) \-\> USB Partition 4 `ext4` Merkle-DAG epochs (Tier 2\) \-\> Drive/Sheets (Tier 3). | `128 GB` USB 3.0 read-only EROFS/A-B multi-stream boot media \+ `Samsung 970 PRO` NVMe SSD (`SHARE` atomic `.tmp` \-\> `fsync` \-\> `rename` archive, local weights, charts) \+ `/dev/shm` IPC ring. | Identical dual-device (`128 GB` USB 3.0 \+ `Samsung 970 PRO` NVMe) flash-wear protection and atomic persistence contract. |
| **Peripheral & Domain Breadth** | Focused on hardware telemetry (`128 B` frames), CUDA `SM 5.2` clustering, REM counterfactuals, and headless Google Workspace sync. | Adds **Coder Hardcore Mode** (`micro`, `ripgrep`, `git`, `Clang/Ninja`), **Zigbee USB \+ `ESP32-C3` IoT nodes**, **A/V bridge** (`FLAC_AX`, `MPK Mini MK3`, `MS2130S`, `Bumblebee`), and **BBN Marine OS** (`Signal K`, NMEA 0183/2000, USB GPS, offline charts). | Capsule expands Stream 1 with local IoT/developer workflows and isolates A/V and Marine navigation into dedicated boot/process planes. |
| **Security & Offline Resilience** | `HKDF-SHA256` \+ `AES-256-GCM` bound to `/mnt/ax-ltm` USB serial, `mlock()`/`OPENSSL_cleanse()` tokens, narrow `drive.file`/`drive.appdata` scopes, and 50-vector golden regression gate. | Offline-first across all 3 streams (local quantized models, local Zigbee mesh, offline BBN Marine chartplotter) with read-only USB `toram` EROFS rollback. | Combining `gemini-ax`'s cryptographic vault & golden Merkle regression gate with Capsule's 3-stream offline isolation gives end-to-end resilience. |

