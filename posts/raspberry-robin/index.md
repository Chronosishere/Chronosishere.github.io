# Deep Dive into the Raspberry Robin Worm and Emulation

Research from my internship at CRAC Learning.

[Download the overview and breakdown (PDF, 2 pages)](posts/raspberry-robin/raspberry-robin-overview.pdf)

## Overview

Raspberry Robin was first seen as a USB worm. It has since grown into a delivery platform that also arrives through fake update prompts and legitimate hosting services, and has been used to deploy ransomware.

## Initial access

| Route | How users are drawn in |
| --- | --- |
| USB media | Files on the drive are run by the user, often under familiar brand names |
| Drive-by download | A web page claims the browser is out of date and offers an "update" |
| Trusted hosting | Payloads are served from well-known services such as GitHub or Google Drive |

## Execution chain

1. The initial file starts a command process.
2. A second-stage DLL is downloaded from a remote server.
3. Privileges are raised by abusing `fodhelper.exe`.
4. `rundll32.exe` and `odbcconf.exe` are used to run the DLL.
5. Persistence is kept through the RunOnce registry key.
6. Command and control goes over Tor.

## Emulation

I emulated the fake-update delivery route and the first phase of infection in a lab, using Caldera and Sliver as command-and-control servers. The goal was to see which behaviours defenders can observe.

## Detection opportunities

- Command shells started from removable drives.
- `fodhelper.exe` spawning unexpected child processes.
- `odbcconf.exe` loading a DLL, especially when started by `rundll32.exe`.
- New RunOnce entries pointing to user-writable locations.
- Tor connections from endpoints that have no reason to make them.
