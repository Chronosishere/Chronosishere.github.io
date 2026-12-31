# WannaCry Ransomware Analysis

This write-up follows the early stages of the sample: the kill switch, the service it installs, and how the next stage is unpacked.

[Download the full analysis with screenshots (PDF, 18 pages)](posts/wannacry/wannacry-analysis.pdf)

## Samples

| File | SHA-256 |
| --- | --- |
| Initial executable | `24d004a104d4d54034dbcffc2a4b19a11f39008a575aa614ea04703480b1022c` |
| tasksche.exe | `ed01ebfbc9eb5bbea545af4d01bf5f1071661840480439c6e5babe8e080e41aa` |

## Kill switch

The sample first tries to reach `hxxp://www[.]iuqerfsodp9ifjaposdfjhgosurijfaewrwergwea[.]com`. If the request succeeds, it stops. If it fails, execution continues.

## Two ways of running

The program checks its command-line arguments to decide what to do.

- **First run:** it creates and starts a service named `mssecsvc2.0`, displayed as "Microsoft Security Center (2.0) Service", then extracts `tasksche.exe` from its own resources into `C:\Windows` and runs it.
- **Run as the service:** it tries to spread to other machines over SMB (port 445), both on the local network and at random addresses.

## The second stage

`tasksche.exe` creates a working folder with a generated name and copies itself there. It also:

- tries to install itself as a service;
- records its working directory in the registry;
- unpacks a set of `.wnry` files along with `taskdl.exe` and `taskse.exe`;
- hides the folder with `attrib +h`.

## Detection opportunities

- A new service named `mssecsvc2.0`.
- `tasksche.exe` being written to `C:\Windows`.
- One host opening many SMB connections in a short time.
- `attrib +h` run by an unfamiliar parent process.
