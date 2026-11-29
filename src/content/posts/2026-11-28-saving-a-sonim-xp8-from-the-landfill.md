---
layout: post
title: "Saving a Sonim XP8 From the Landfill, With a Webcam and a Keyboard Hub"
dek: "My rugged phone got its last security patch in March 2022. Three days of work with AI agents put mainline Linux on it. The part I'm proudest of is the bench: a webcam, a microphone and a USB hub that let the agents test without me."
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

Today we will be talking about an old phone, a webcam, and how a few AI agents kept a perfectly good piece of hardware out of the trash.

The phone is a Sonim XP8. If you've never seen one, it's a rugged handset built for people who work outside. It has a screwed-down case rated IP68/IP69K (dust, water, and pressure washers), a 4,900 mAh battery you can swap out, a touchscreen that works with gloves on, and dedicated push-to-talk (PTT) and SOS keys on the side. There is nothing wrong with the hardware on mine.

The software is another story. To be honest, this phone was always sluggish running Android, and it was always way behind on Android versions. I've long thought that if I could just load my own thing on it, it would really shine with that rugged hardware and those physical buttons.

Then the updates stopped altogether. My unit runs Android 10 with a security patch level of March 1, 2022, on top of a 4.4 Linux kernel. Sonim stopped shipping updates for it, so that is where it stays. For comparison, the current version of Android is 17, which came out this past June. That puts my phone seven major versions behind, with more than four and a half years of monthly security patches it never received. The kernel is even further back. The 4.4 series first came out in January of 2016, and the latest stable Linux release today is 7.3. That is a gap of nearly eleven years. AT&T wasn't able to carrier-unlock it either, due to a technical problem on their end. To top it off, the setting that lets you unlock the bootloader (the small program that decides what operating system the phone is allowed to start) was greyed out.

So I had a phone with years of life left in the hardware and none left in the software. New vulnerabilities get published every single week, and a phone frozen in early 2022 gets none of the fixes. That's just not something I'm willing to put on my network. Usually the next stop for a device like this is a drawer, and after the drawer comes the landfill.

The good news is that it's not going to the landfill. As of this week my XP8 boots a mainline Linux kernel (7.2, just one release behind the newest) from a microSD card, and the display, touch, GPU, speakers, charging, both cameras, and Bluetooth all work. I did it with AI agents, and I can tell you I don't think I would have gotten there without them.

## So why do phones like this end up in the trash?

Getting a current Linux kernel onto an old phone is slow and tedious work. The kernel has no idea what is inside the phone until somebody tells it. That description is called a device tree, and it is basically a parts list: which regulator powers the touch controller, which clock the display needs, which pins the vendor reserved for itself, and so on for every chip on the board.

The vendor's own version of that list is buried inside a firmware image. So you dig it out, compare it to the closest phone that Linux already supports, try to boot, and then stare at a black screen for a while.

Popular phones have volunteers who do this for fun. A niche rugged handset from 2018 mostly doesn't, and I just don't have six months of evenings to spend on one phone.

That is the math that changed. I started poking at the phone on the evening of November 25th. By 2:49 AM on the 27th I had an SSH session into Linux running on it. Reading a device tree that is thousands of lines long and comparing it against the Sony phone that uses the same chipset takes an agent a few minutes.

## Rules first, then tools

Before any agent got near the phone, we wrote the rules down. They live in a file named `AGENTS.md` at the top of the repo, and rule number one (in bold) is "Do not touch the phone without explicit human approval."

A few of the others:

- Never write to the partitions that hold the IMEI and radio calibration. Those can't be recreated.
- Never flash a specific list of bootloader partitions. The file calls that list "the hard-brick profile."
- Keep an append-only worklog of every single change made to the phone or to my workstation.

That worklog is 1,460 lines long now, and every number in this post came out of it.

The very first job was a backup. Qualcomm phones have a low level recovery mode called Emergency Download (EDL), and the agents used it to copy 67 partitions off the phone and verify 68 out of 68 checksums. Then I copied the whole thing over to an encrypted USB drive and we verified it again from there. Nobody talked about unlocking anything until that was done.

I can't take credit for the unlock itself. The folks behind the [ndoo/sonim-xp8-gsi](https://github.com/ndoo/sonim-xp8-gsi) project and an XDA thread figured that out, and it is a really neat trick. You swap in an older debug build of the bootloader, then flip a single bit in the last byte of a partition named `frp`. What the agents added was checking the work. They ran all 441 functions of that bootloader through Ghidra (a reverse engineering tool) and found the exact spot where it reads that bit. That meant I wasn't flashing some file off the internet on faith.

The first attempt failed anyway! Android started up before the bootloader got its turn and apparently cleared the bit. On the second try we went through the recovery menu so that Android never ran, and by 10:41 PM the phone reported `unlocked: yes`.

## Cool, so it's unlocked. Now what?

Now Linux boots, prints a few lines on the screen, and the phone resets. Over and over again.

It took six instrumented boots to track this one down. The agent built a boot image that saved a checkpoint to the SD card at every step, and then read back where the trail stopped. The answer was a strange one. The kernel was fine. The trouble was that if Linux turned on its USB port while the cable was plugged into my computer, the phone would hard reset about 0.3 seconds later. Six out of six attempts with the cable attached died that way. All three attempts with the cable pulled survived.

Note: We still don't know why it does that.

The workaround was simple though, and the workaround was me. For every test boot I had to pull the USB cable, wait for a countdown on the phone's screen, and then plug it back in. On one run I missed the banner and we lost the boot. So there I was at 2:46 in the morning, working as a cable-puller for a language model.

## Giving the agents eyes, hands, and ears

If you only read one section of this post, make it this one.

The agents were stuck waiting on me for two things. They couldn't see the phone's screen, and they couldn't unplug the cable. It turns out both of those can be fixed with things that were already sitting on my desk.

### Eyes

I pointed a Logitech C920 webcam at the phone. (It threw USB errors on the first port I tried, so I had to move it to a port directly on the motherboard. Of course.) The agent wrote a short shell script that grabs a single 1080p frame and saves it as evidence. The phone lies sideways in the picture, so the console text runs up the left edge and the agent just reads it that way. When I left that evening the room lights went off and the photos turned to mush. The agent ran a focus sweep, settled on a manual exposure and a fixed focus value, and saved those in the script.

This paid off within the hour. One test boot left the screen lit up but blank, with a faint blue tint to it. The agent matched that shade of blue to a line in the vendor's device tree. It turns out that is the color the display controller shows when it is running but not getting any data. So the screen itself was alive and the problem was somewhere upstream of it. One bisect later we had the cause, which was two clocks that the kernel was switching off because it thought they were "unused."

![A close webcam photo of the Sonim XP8's screen in a dark room, with a few lines of white Linux console text at the top.](/assets/images/2026/11/xp8-bench-webcam-console.jpg)

*What the agent sees. This is the frame that confirmed a clean boot with none of the workaround flags.*

### Hands

This one was harder. The USB ports on my motherboard can't cut power to an individual port. However, the hub built into my System76 Launch Heavy keyboard can. With a tool called `uhubctl` and a couple of files under `/sys`, an agent can switch the phone's port off and back on from software. As far as the phone can tell, somebody pulled the cable.

We wrote a skill file for the agents explaining how to do this, and it has my favorite warning in the whole project. It lists the ports that must never be turned off. One of them is my wireless mouse receiver. Another one is the keyboard itself.

Put the camera and the hub together and you get a script named `xp8-cycle.sh`. With one command it sets up a test boot, reboots the phone, takes photos at 20, 32, and 44 seconds, cycles the USB port, waits for SSH, collects the logs, and takes one last photo. The worklog entry from that afternoon says it best: "No operator action is needed for a test boot any more."

![A webcam photo of the phone's screen showing the U-Boot bootloader: a small U-Boot submarine badge, a larger submarine drawn in text characters, the line "Model: Sonim XP8 (XP8800)", and messages about loading a kernel from the microSD card.](/assets/images/2026/11/xp8-uboot.jpg)

*The 20 second photo from one of those cycles. That's U-Boot (submarine and all) finding the microSD card and loading our kernel.*

### Ears

The webcam also has a microphone. So when the agent got the speakers working, I suggested it try listening. It played a 1 kHz tone out of the phone for three seconds and recorded the room. The tone showed up 71.7 dB above the noise floor at 999.8 Hz. That's the speakers confirmed, by a robot, with nobody in the room.

It tried the same trick on the vibration motor, and I have to give it credit for being honest about the result. The recordings were only about 3.9 dB louder at the motor's drive frequency while it was running. The log calls that "a weak hint, not proof. Still to be felt by a person."

It turns out a person wasn't needed after all. The next day the agent got the phone's accelerometer working, and then used it to let the phone feel itself shake. It recorded the motion sensor, fired the vibration motor for 2.5 seconds in the middle of the recording, and compared. With the motor off the phone measured about 0.03 m/s² of movement. With the motor running it measured about 0.39, which is more than ten times as much. It ran the whole thing a second time and got the same answer. So the phone confirmed its own buzz!

## What happened when I left the room

That evening I was gone for several hours. Before I left I told the agent to finish whatever it could without me. The limits stayed the same: test boots from the SD card only, and nothing that touches the internal storage or the modem.

Here is what the log says it got done while I was out:

- Rebuilt the kernel twice.
- Got the status LED working, then took a photo of each color to make sure red was really wired to red. (It saved those photos under the wrong color names the first time, and the log says so.)
- Brought up the audio processor and both speakers.
- Proved the GPU could draw a triangle.
- Ran a 40 minute battery drain test. It did that by switching off its own USB power and leaving a timer running to switch it back on.
- Wrote the first two Rust programs for the phone, a button daemon and a home screen. More on those in a minute, because they are my favorite part.

While all that was going on I answered seven questions from my other phone over SSH, one at a time.

Then it hung the phone.

At 7:39 PM it booted a Wi-Fi test configuration that froze the kernel before the safety net could catch it. The phone just sat there on a frozen boot screen. The worklog entry is titled "FAILURE" and it doesn't make excuses. The project's own notes had already warned about the exact chip involved, and the agent wrote: "I did not check the pre-written fragment against that before booting it. That is my error."

What it did next is the reason I trust this setup. First it took photos to make sure the phone really was hung. It cycled the USB power, which did nothing. It considered letting the battery run all the way down and decided against it, since the phone would just start back up into the same hang ("It costs a deep discharge of the battery and gains nothing"). After that it wrote up a table of every route it had tried or ruled out, and concluded that recovery "needs someone to hold Power." Then it wrote the recovery script, did not run it, and went back to working on things that didn't need the phone.

The phone stayed hung for 6 hours and 16 minutes. When I got back I held down Power and Volume Down, said go, and about three minutes later it was booting normally again. Nothing on the internal storage had been touched.

So that is how the work got divided up. The agent ran dozens of boots that I never would have had the patience for, and I pressed a button when a button needed pressing. Anything that could cost me the phone was still my call.

## Warning, it's about to get real nerdy

Getting Linux to boot was never the whole point. What I really want is a field handheld that makes good use of those big side keys, and that means writing my own software to sit on top. The plan was to write that part in Rust.

So while I was out, the agent wrote the first layer of it. There are two programs.

The first is `xp8-buttond`, the button daemon, and it is 399 lines long. It watches the phone's physical keys and announces what happens as plain lines of text on a Unix socket, things like `ptt down`, `ptt up`, and `sos armed`. Push-to-talk works like you'd expect, on while you hold it. SOS is guarded, which means you have to hold it down for a full three seconds before it counts. If you let go early the daemon reports `sos cancelled` and that's the end of it. It also turns the status LED green while PTT is held and red once SOS fires, along with a buzz from the vibration motor.

The second is `xp8-shell`, the home screen. It is 879 lines of Rust and uses no third-party libraries at all. It draws directly to the framebuffer and reads the touch controller on its own. It even carries its own font, a 5 by 7 bitmap with capital letters only, in a file that is 55 lines long. You get a status bar with a clock and the battery level, a banner that turns green for PTT and red for SOS, and six tiles that are about 28 mm across, which is big enough to hit with gloves on. Everything is white on black, and a tile turns yellow when it is active.

![The phone's home screen, white on black, with a clock and battery level at the top, a red banner reading SOS ACTIVE, and six large tiles: Info, Torch, Bright minus, Bright plus, Buzz and LED off.](/assets/images/2026/11/xp8-sos-active.jpg)

*The home screen with SOS triggered. Nobody was holding the key. Also, the clock is wrong.*

The really impressive part to me is how it got tested. Nobody was there to press anything. So the agent added two commands to its hardware test tool that inject key presses and screen taps into the real input devices, and then it used the webcam to check the results. It tapped TORCH and confirmed that the flash LED came on and the tile turned yellow. It "held" SOS for one second and got `sos armed` followed by `sos cancelled`. Then it held it for 3.6 seconds and got `sos triggered`, a red banner, and a red LED. That is the photo above. Between the two programs there are also twelve unit tests, and the shell can render preview images on my workstation without the phone being attached at all.

It also caught something nobody had asked about. The clock on the shell said 14:35 UTC when it was actually 23:45. That wasn't a bug in the shell. The phone has no network time, and nothing had ever set its clock. The log notes that the shell "will need a time source."

Note: This is a first version, and the log is upfront about the limits. Capital letters only, no GPU drawing, no lock screen, and single taps only.

Also, SOS doesn't actually call anyone yet. Deciding what it should do was one of those seven questions I answered that night, and my answer was to leave it alone for now. Another one of the seven was which UI toolkit to use. I picked [Slint](https://slint.dev/), and the agent started on that version on my workstation during the hours the phone was hung. It hasn't run on the phone yet.

## So where does it stand?

To be clear, this is not a daily driver yet and I don't want to oversell it.

Here is what works on mainline Linux today: the display, touch, the GPU, charging and the battery gauge, the flashlight, the status LED, both speakers, both camera sensors, the accelerometer, the vibration motor, Bluetooth, and all nine physical keys. The cellular modem boots up as well. Wi-Fi is the open fight. Its firmware loads, reports that it is ready, and then crashes about 130 milliseconds later. Linux still runs from the SD card, and stock Android is still sitting on the internal storage in case I need it.

After three days there are 312 webcam photos in the evidence folder and 153 commits in the repo.

## Why I'm writing this down

Most of what you read about AI these days is either hype or dread. I wanted to share one case where it simply did some good. A well built device that still worked was headed for the trash because nobody gets paid to keep its software alive. The fix was a big pile of tedious, careful work that could be checked at every step. These tools are really good at that kind of work, as long as a person sets the rules and stays responsible for the outcome.

Everything we learned about the hardware is published as a [reference for the Sonim XP8](/xp8/), and the source is up on [GitHub](https://github.com/kerryhatcher/XP8). Hopefully the next person who finds one of these in a drawer won't have to start from zero.

If you have an orphaned device, a webcam, and a USB hub that can switch its own ports, then you already have most of a robot test bench. Go ahead and give it a shot. Just write the rules down before you plug anything in.

*A note on how this was made: an AI agent drafted this post from the project worklog, and I edited it. All the numbers come from that log.*
