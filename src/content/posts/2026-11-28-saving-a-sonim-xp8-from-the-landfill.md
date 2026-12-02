---
layout: post
title: "Saving a Sonim XP8 from the Landfill with a Webcam and a Keyboard Hub"
dek: "My rugged phone got its last security patch in March 2022. Three days of work with AI agents put modern Linux on it. The part I'm proudest of is the bench: a webcam, a microphone, and a USB hub that let the agents test without me."
date: 2026-11-28T21:00:00.000-05:00
tags:
  - "ai"
  - "linux"
  - "hardware"
  - "right-to-repair"
authors:
  - "Kerry Hatcher"
feature_image: "/assets/images/2026/11/xp8-linux-boot-tux.jpg"
feature_image_alt: "A webcam photo of a phone screen in a dark room: eight Tux penguin logos in a row across the top, with Linux startup messages scrolling beneath them."
feature_image_caption: "Linux starting up on the Sonim XP8, one penguin per CPU core. The webcam that watches the phone takes this photo 32 seconds into every test boot."
---

I just couldn't throw my Sonim XP8 in the trash. Nothing on it is broken. Sonim built it for people who work outside, so the back cover screws down tight enough to survive a pressure washer. The battery pops out. The touchscreen works with gloves on. And down the side are big push-to-talk (PTT) and SOS buttons.

Running Android on it was always slow, though, and Sonim stayed way behind on Android versions. For years I thought it would be a lot better if I could put my own software on it and actually use the case and those side buttons.

Then updates stopped altogether. Mine is stuck on Android 10 with a security patch from March 2022, running on top of a core Linux system (the kernel) from 2016. AT&T wasn't able to carrier-unlock it because of a technical problem on their end, and the setting to unlock the bootloader (the small program that decides what operating system the phone is allowed to start) was grayed out.

New security holes show up every week, and I'm not hooking a phone stuck in early 2022 up to my home Wi-Fi. When the hardware still works fine but the software is dead, most phones end up sitting in a drawer for a while before going in the trash.

This one didn't. As of this week, my XP8 starts up Linux from a microSD card: kernel 7.2.15 with my patches and a cellular driver set on top, and a working screen, touch, graphics, speakers, charging, Bluetooth, Wi-Fi, cellular data, the sensors, and both cameras. I did the work with AI agents over three days, and I don't think I would have gotten there without them.

## Why phones like this end up in the trash

Somebody has to tell Linux what Sonim put on that board. The file for that is called a device tree. It's a map of the hardware, right down to what drives the screen and where the touch sensor gets its power. I wouldn't want to make that list by hand.

You usually start by digging the manufacturer's own hardware map out of the phone's factory software and comparing it with the closest phone Linux already supports. Then you try to start the phone up and stare at a black screen until you spot what's missing. Popular phones have volunteers who do this as a hobby, while a 2018 rugged phone mostly doesn't, and I don't have six months of evenings to put into it.

I started poking at the XP8 one evening, and by the next night I could log into it from my computer (over SSH) and look around. Having an agent compare the XP8's hardware map against a Sony phone built around the same main chip made a huge difference. In a few minutes it worked through a parts list that would have eaten up my entire night.

## Rules first, then tools

I didn't let an agent touch the phone until I wrote the ground rules into a file called `AGENTS.md` right at the top of the project folder. Rule one is in bold right at the top: "Do not touch the phone without explicit human approval."

A few of the others:

- Never touch the sections of storage that hold the phone's unique ID number (IMEI) and cellular radio tuning. Those can't be recreated.
- Never overwrite a specific list of startup sections, since breaking those turns the phone into a permanent paperweight. The file calls that list "the hard-brick profile."
- Keep a running log where entries can only be added, never erased, recording every change made to the phone or to my computer.

I went back through that worklog to piece together how the three days played out.

I didn't want to hear the word "unlock" until I had those files on an encrypted USB drive and had checked them again. Those were copies of every section of the phone's storage, pulled by the agents using Qualcomm's Emergency Download (EDL) mode. That's the recovery mode you can still get to when the phone won't boot normally. The agents made a checksum for each file when they copied it off the phone. Think of it as a fingerprint for the file. If the copy on the USB drive had changed, the fingerprint wouldn't match.

I can't take credit for the unlock trick. The people behind [ndoo/sonim-xp8-gsi](https://github.com/ndoo/sonim-xp8-gsi) and an XDA forum thread worked out that you can load an older test version of the phone's startup software and flip a single bit at the end of a hidden settings section called `frp`. I didn't want to flash some random file off the internet on faith, so I had the agents open that file in Ghidra, a tool for inspecting compiled programs, and confirm where it reads that switch.

The first try failed. Android started up before the startup software got its turn and apparently reset the switch. On the second try I booted through the recovery menu so Android never ran, and that evening the phone reported `unlocked: yes`.

## Unlocked, and stuck in a reboot loop

Once the bootloader was unlocked, Linux would start up, print a few lines to the screen, and immediately restart the phone in an endless loop.

The agent ran six test restarts with a modified image that wrote a progress note to the SD card at each step. Checking where the trail stopped showed that Linux itself was fine. Whenever the phone switched on its USB port while still plugged into my computer, it forced an instant restart. Six out of six tries with the cable plugged in died right there. All three tries with the cable unplugged started up fine, and I still don't know why.

There was an easy way around it, except I had to be the one doing it. Every single test restart, I had to yank the USB cable, wait for a countdown banner on the screen, and plug it back in. One time I missed the banner and ruined the boot. It was almost three in the morning and I was sitting at my desk pulling cables for an AI.

## Giving the agents eyes, hands, and ears

Two things kept the agents waiting on me: they couldn't see what was on the phone's screen, and they couldn't unplug the USB cable. I already had gear on my desk to handle both.

### Eyes

I pointed a Logitech C920 at the phone. The USB port I tried first kept throwing errors, so around to the back of the computer it went. The agent wrote a little script to take a picture whenever it needed to see how a boot went. The phone is sideways in the picture, with the startup text running up the left edge. The agent reads it sideways. That night I left and the lights went off. Every shot came out blurry. After trying a few focus settings, the agent saved a manual exposure and fixed focus in the script.

A little under an hour later the screen came up blue. Just the faint blue of the backlit screen, with no picture on it. The agent went looking for that color in Sonim's hardware map and there it was. It's what the display chip puts on the screen to test it when there's power and no picture coming in. That was enough to prove the display worked. To find out what had gone wrong earlier in startup, the agent walked the changes back one at a time. It came down to two timing signals the system had decided were "unused" and shut off.

![A close webcam photo of the Sonim XP8's screen in a dark room, with a few lines of white Linux console text at the top.](/assets/images/2026/11/xp8-bench-webcam-console.jpg)

*What the agent sees. This is the frame that confirmed a clean startup with none of the workaround settings.*

### Hands

Unplugging the cable in software was trickier. The USB ports on my computer can't cut power individually, but the USB hub built into my System76 Launch Heavy keyboard can. Using a small Linux utility (`uhubctl`) and a couple of built-in system controls, an agent can switch the phone's USB port off and back on from software. As far as the phone can tell, someone physically pulled the cable.

I wrote an instruction file documenting how to do this, and it includes my favorite warning in the whole project: a list of ports that must never be switched off, including my wireless mouse receiver and the keyboard itself.

I combined the webcam script and the keyboard hub into one script called `xp8-cycle.sh`. When you run it, it sets up a test version, restarts the phone, takes a few startup photos, and switches the USB port off and back on. Then it waits until it can log in over SSH, collects the logs, and takes one last photo. That afternoon the worklog noted: "No operator action is needed for a test boot any more."

![A webcam photo of the phone's screen showing the U-Boot bootloader: a small U-Boot submarine badge, a larger submarine drawn in text characters, the line "Model: Sonim XP8 (XP8800)", and messages about loading a kernel from the microSD card.](/assets/images/2026/11/xp8-uboot.jpg)

*An early photo from one of those cycles. That's U-Boot, the startup software (submarine and all), finding the microSD card and loading my Linux system.*

### Ears

When the speakers started working, I told the agent to use the webcam's built-in microphone. It played a steady tone on the phone while recording the room. That same tone came through clearly in the recording, proving the speakers worked with nobody in the room.

The agent tried listening for the vibration motor next. There was a small rise in volume right at the pitch it buzzes at. Would I check it off based on that? Here's what the log said: "a weak hint, not proof. Still to be felt by a person."

As it happened, a person wasn't needed after all. The next day the agent got the phone's motion sensor (accelerometer) working and used it to let the phone feel itself shake. It ran the motor briefly while recording readings from the sensor, saw the phone shake more than ten times as much as at rest, and repeated the test once more to get the same result.

## What happened when I left the room

That night I had to step out for several hours. Before heading out, I told the agent to work through whatever it could on its own under the same rules: test startups from the SD card only, and don't touch internal storage or the cellular modem.

According to the worklog, here is what it knocked out while I was gone:

- Rebuilt the core Linux system twice.
- Got the status light going and snapped a photo of each color to check that red was really wired to red. (It mixed up the color filenames on the first pass and logged that mistake.)
- Got the sound chip and both speakers working.
- Proved the graphics chip could draw a basic shape on screen (a triangle).
- Did a 40-minute battery drain test by turning off its own USB port and setting a timer to turn power back on.
- Wrote the first two custom programs for the phone (in the Rust programming language): a background service for the physical buttons, and a home screen.

While all of that was running, I answered seven questions from my other phone over SSH, one at a time.

Then it hung the phone. While I was out, the agent tried a Wi-Fi test setting that froze the phone halfway through starting up, too early for the safety net to catch it. When I read the worklog later, that section was just titled "FAILURE." My project notes already had a warning about that chip, and the agent admitted it had booted the test without checking them first and took the blame.

What happened after the freeze is why I'm fine leaving this bench running while I'm away. First it took photos to verify the phone was really hung, then switched USB power off and on, which didn't help. It thought about letting the battery die completely and decided against it, since the phone would just restart into the same freeze ("It costs a deep discharge of the battery and gains nothing"). Then it wrote up a table of every recovery option it had tried or ruled out and concluded recovery "needs someone to hold Power." It wrote the recovery script, didn't run it, and went back to work that didn't need the phone.

The phone sat frozen for hours. When I got back, I held down Power and Volume Down, told the agent to go, and about three minutes later it was starting up normally again. Nothing on internal storage had been touched.

Dozens of restarts. I know myself well enough to know I would've gotten tired of sitting there for those. The agent handled them and I was happy to let it. I'd come back if it needed a button held down, and if there was any chance of ruining the phone, I made the call.

## Building the software on top

I didn't do all this just to see Linux start up. I want a field handheld that makes use of those big side keys, so I planned to write my own software (in Rust) to run on top of it.

While I was away, the agent wrote the first layer as two separate programs.

Say I want another app to know when I've got my thumb on the push-to-talk button. That app can listen for `ptt down` and `ptt up` right on the phone. Those are short text messages from the first program, `xp8-buttond`, which watches for button presses and releases in the background. PTT stays on and the light stays green while I hold the button. SOS has a message too, `sos armed`. I gave that button a three-second hold because it's easy to bump a side key. If I let go too soon, apps get `sos cancelled`. Once SOS fires, the status light goes red and the vibration motor buzzes.

The second program, `xp8-shell`, is a simple home screen built from scratch with no outside software libraries. It draws pixels straight onto the screen, reads taps directly from the touchscreen, and includes its own simple all-caps lettering. At the top is a status bar with a clock and battery level above a banner that turns green for PTT and red for SOS, and below that are six tiles big enough to hit with gloves on. Everything is white on black, and an active tile turns yellow.

![The phone's home screen, white on black, with a clock and battery level at the top, a red banner reading SOS ACTIVE, and six large tiles: Info, Torch, Bright minus, Bright plus, Buzz and LED off.](/assets/images/2026/11/xp8-sos-active.jpg)

*The home screen with SOS triggered. Nobody was holding the key. Also, the clock is wrong.*

Because nobody was around to press buttons, the agent added two commands to its test tool that simulate real button presses and screen taps, then checked the results through the webcam. Simulating a tap on TORCH turned on the flashlight and turned the tile yellow. It "held" SOS for one second and got `sos armed` then `sos cancelled`, and holding it past three seconds produced `sos triggered`, the red banner, and the red light shown above. The two programs also include twelve automated self-tests, and the home screen can save preview pictures on my computer without the phone even plugged in.

While running those tests, it also noticed the clock on the home screen was off by hours. That wasn't a bug in the home screen; the phone has no internet connection to sync the time and nothing had set its clock yet, so the log noted the shell "will need a time source."

This is just a first version, and the log lists what it doesn't do yet: capital letters only, basic software drawing instead of using the graphics chip, no lock screen, and single taps only. SOS doesn't call anyone yet either, since one of those seven questions I answered from my other phone was what SOS should do and I told the agent to leave it alone for now. Another question was which interface toolkit to use going forward. I picked [Slint](https://slint.dev/), and the agent rebuilt the home screen with it. By November 29 that Slint version, which the project calls HatchPhone, was the phone's default home screen.

## Where things stand

I'm still carrying my other phone.

Here's what I have on the bench. With modern Linux I have a working screen, touch, graphics, charging and a battery readout. The flashlight and status light work, as do both speakers, the vibration motor, Bluetooth and all nine buttons. The sensors send live readings for motion, compass, pressure, temperature, light and proximity. Both cameras capture full frames. The rear camera works in all five of its modes, up to 12 megapixels, but its autofocus motor doesn't respond yet.

Wi-Fi works. The phone joins my home network on its own at boot, and I can log in over SSH across Wi-Fi. The fix came down to a board-data file the Wi-Fi chip loads and a patch to how the phone maps memory for it.

Cellular data works too. The phone registers on the carrier's LTE network, and the connection comes up at boot without me doing anything. I've shared it to my workstation over USB and as a Wi-Fi hotspot, and HTTPS pages loaded through it. The modem's settings are copied into memory from the phone's own data at boot, and the storage stays read-only.

The home screen has an Info hub with six panels, including live sensor readings, radio status and Wi-Fi details. It also opens a browser that takes an address typed on the on-screen keyboard, loads HTTPS pages, follows links, scrolls, goes back, and exits to the home screen. The Camera key takes a screenshot, and holding it records a short video.

Two caveats on the software. Kernel.org lists 7.2 as end-of-life, and the newest stable release is 7.3. This phone runs 7.2.15 with my patches and the cellular driver set on top, and hasn't moved to 7.3 yet. The rear camera also runs on a draft driver written during this project, so it isn't in mainline Linux.

I'm booting everything off the microSD card. If I need stock Android, it's still on internal storage. The unlock wiped my personal data, though, so it would come back as a fresh setup.

After those three days, I had hundreds of webcam shots to dig through and a long trail of saved code changes to go with them.

## Why I'm writing this down

I'd been wanting to put Linux on my XP8 for years. The thing that finally got me there was a camera pointed at the screen. I could get up from the desk and the picture would still be there when I got back, showing whatever the phone had managed to put on the screen. I even kept the one where it froze. When somebody else takes a shot at getting Wi-Fi, cellular data and the cameras working on an XP8, at least they'll be able to see where I got stuck and how I got past it.

Everything I learned about the hardware is published as a [reference for the Sonim XP8](/xp8/), and the source is up on [GitHub](https://github.com/kerryhatcher/XP8). Hopefully the next person who pulls one of these out of a drawer won't have to start from scratch.

If you have an abandoned device, a webcam, and a USB hub that can switch power per port, you already have most of a test bench. Give it a shot, and just make sure you write the rules down before plugging anything in.
