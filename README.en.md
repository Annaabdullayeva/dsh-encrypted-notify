# DSH Encrypted Notify · beta-1.0

[简体中文](README.md) | English

Get your DeepSeek Harness Web sign-in link after startup. The plugin encrypts the LAN URL and its launch token locally with AES-256-GCM by default, sends the ciphertext through your existing DSH-IM bot, and provides a standalone offline HTML decryptor.

## Screenshots

![Encrypted startup notifications in Settings](docs/screenshots/settings-entry.en.png)

Manage delivery targets, the offline decryptor, recipient verification, startup delivery and advanced settings under **Settings → Encrypted startup notifications**.

![Encrypted startup notifications settings panel](docs/screenshots/plugin-panel.en.png)

## Why this exists

Say you run DSH Web on a headless server: a Raspberry Pi, a NAS, or a repurposed Android phone. The LAN address can change after a reboot, and DSH issues a new launch token. You don't want to SSH in just to find the new URL, and you don't want a messaging provider to read a link that can sign in to your server.

This plugin does one thing: **send the current entry point back to you.** It does not use a language model, require an additional public server, or need a dedicated decryptor app. Your receiving device still needs network access to DSH; the plugin does not create a tunnel. On headless Android devices, [dsh-termux-adb-clashMeta](https://github.com/Annaabdullayeva/dsh-termux-adb-clashMeta) is a separate, optional plugin for controlling Clash Meta.

## Compatibility

| DSH Web version | Support |
| --- | --- |
| `0.2.2-rc.1` through `0.2.2-rc.5` | Uses the older Web authentication interfaces |
| `0.2.3-alpha.x` | **Not supported**: the old sign-in URL interface was removed, and the required device identity interface was not yet included in the standard Web profile |
| `0.3.0-alpha.1` and later | Uses the newer Web interfaces; subsequent interface changes require revalidation |

This is an interface compatibility range, not a claim that every release was tested. Enable [DSH-IM](https://github.com/xmanrui/dsh-im) (`@xmanrui/dsh-im`) with proactive delivery support and at least one saved delivery target. The plugin does not filter configured accounts by platform; DSH-IM determines which targets support delivery.

## Installation

### Option 1: Install from the DSH interface (recommended)

Open **DSH → Plugins → Add plugin**, then install and enable these packages in order:

| Plugin | Enter in **Add plugin** |
| --- | --- |
| DSH-IM (skip if already installed) | `@xmanrui/dsh-im` |
| Encrypted startup notifications | `github:Annaabdullayeva/dsh-encrypted-notify` |

You do not need to clone the repository manually. If you already installed a local copy of the same bundle, remove it before installing from GitHub. Refresh the page after installation; if the settings entry does not appear, restart DSH Web.

### Option 2: Install a local checkout from the terminal

Run these commands on the DSH Web host. You need Git and pnpm available to DSH (`pnpm --version` is a useful check). If needed, install and enable DSH-IM first:

```sh
dsh plugin --profile web add -w @xmanrui/dsh-im
```

Clone the plugin from GitHub:

```sh
git clone https://github.com/Annaabdullayeva/dsh-encrypted-notify.git
cd dsh-encrypted-notify
```

Then add the local directory. In Bash:

```sh
dsh plugin --profile web add "file:$PWD"
```

In PowerShell:

```powershell
dsh plugin --profile web add "file:$((Get-Location).Path)"
```

If the CLI did not enable the plugin, enable it in **Settings → Plugins**. Alternatively, use **Add plugin** and enter the absolute path to the cloned directory containing `package.json`. Keep that directory in place. When replacing an existing local install with the same name, remove the old bundle first in the plugin manager. Restart DSH Web and refresh the browser.

DSH Web must bind to a reachable RFC 1918 private IPv4 address, and its advertised URL must match the listening origin. Replace the example address with the server's own LAN address:

```sh
dsh web --host 192.168.1.20 --port 3080 --no-open
```

Loopback addresses, public addresses and domain names are not supported as notification entry points. Do not forward the DSH Web port directly to the public internet.

## First-time setup

1. In **Settings → IM bots**, configure and test a saved delivery target for your own private chat, not a group or public channel.
2. In **Settings → Encrypted startup notifications**, refresh the list, select the bot and target, and save. An offline account or missing target will not cause the plugin to switch recipients automatically.
3. Leave **Encrypt startup notifications** on. Generate a key and download your personal HTML decryptor. Open the saved file in a regular browser, not an in-app chat preview or an online decryptor.
4. Send an encrypted test. Paste the received `DSH1.` ciphertext into the decryptor and enter the six-digit code back in the settings page within 10 minutes. The test does not include a real sign-in link.
5. Send an encrypted sign-in link manually to confirm it works, then turn on startup delivery. The switch applies to the next startup and does not send immediately.

The startup notice is submitted successfully at most once per DSH Web process. The plugin can wait up to about five minutes for the bot to become ready. It does not retry an ambiguous delivery result. A platform accepting a message is not a read receipt. If local HTML or Web Crypto does not work on your phone, try a desktop browser.

## Message templates and delivery mode

Edit and save the text in **Advanced settings → Notification template**. A template can look like this:

```text
DSH is online. Started at {online_at}. Sign-in link: {login_url}
```

- `{online_at}`: process start time with the host time-zone offset. Optional, at most once.
- `{login_url}`: complete URL and launch token. Required exactly once. The preview uses sample data; the decrypted output shows the full link as plain text.
- Templates are limited to 600 UTF-8 bytes. Expressions and other brace syntax are not supported, and HTML, Markdown and scripts are not executed. Changing the template does not require a new decryptor.

**Encryption is on by default.** If you explicitly turn it off in Advanced settings, the platform and recipient can read the full URL and token. The decryptor and verification panels are hidden, but the existing key and recipient verification are preserved. Changing modes does not send immediately. When enabling encryption without a verified recipient, verify the recipient before turning automatic delivery back on.

## Security boundaries

- **The HTML file is the key.** Each personalized file contains the shared key. Obfuscation is not protection against someone who has the file. Keep it on a trusted device; do not share it through chat, cloud storage, issue trackers or Git. If you suspect exposure, disable automatic delivery, rotate the key, and verify again. Restart DSH to rotate its launch token and review existing sign-ins. Key rotation cannot take back old ciphertext.
- **Encrypted notifications do not replace HTTPS.** Downloading the HTML file or opening a DSH link over HTTP can expose the key, token or Web traffic to someone on the network. Use HTTP only on trusted LANs. On untrusted networks, use HTTPS with a trusted certificate matching the address.
- The messaging provider can still see metadata such as sender, recipient, time and size. The plugin does not provide forward secrecy. Decrypted messages display the full token; do not forward them or include them in screenshots.

## Tests and feedback

Run `node --test` in the source directory. Tests use synthetic data and mock bots and do not send real notifications. When reporting a problem, include DSH, DSH-IM and plugin versions and the failing step. Remove account IDs, cookies, tokens, sign-in links and personalized decryptors from reports.

[MIT License](LICENSE)
