# AuraTube

AuraTube is a background-first audio player for listening to YouTube streams and local retro game music files across sessions and devices.

## Language

### Audio & Playback

**Track**:
A single playable audio item—either a YouTube stream or a local VGM/VGZ file—with its title, author, duration, artwork, and optional **Sound Chip** metadata.
_Avoid_: Video, song, item, media object

**Sound Chip**:
A retro audio hardware synthesizer (such as SN76489 PSG, YM2612 FM, YM2413, YM2151, Game Boy DMG, or NES APU) detected from a local VGM/VGZ header and rendered to PCM audio.
_Avoid_: Emulator, synth tag, retro codec

**Playback Session**:
The active listening state of the current **Track**, encompassing play/pause status, playback position, playback speed, repeat mode, active **Loudness Normalizer** profile, and **Sleep Timer** countdown.
_Avoid_: Player state, audio status

**Sleep Timer**:
An automatic stop schedule that pauses the **Playback Session** either after a countdown (with a 5-second fade-out) or at the end of the current **Track**.
_Avoid_: Alarm, shutdown clock

**Loudness Normalizer**:
An optional dynamic audio compressor and cross-track leveler that attenuates sudden loudness jumps between **Tracks** using selectable profiles (*Soft*, *Normalized*, *Studio / Night*).
_Avoid_: Equalizer, volume booster

### Library & Synchronization

**Queue**:
The ordered list of **Tracks** lined up for sequential playback, with a pointer to the currently active **Track**.
_Avoid_: Up next, active list, deck

**Playlist**:
A named, user-curated collection of **Tracks** that can be reordered, edited, and loaded into the **Queue** as a whole.
_Avoid_: Folder, album, collection

**Channel Subscription**:
A YouTube creator feed tracked by the user to surface newly published **Episodes** since the user's previous visit.
_Avoid_: Follow, creator profile

**Episode**:
A **Track** published by a **Channel Subscription** that carries a publication timestamp and a seen/unseen indicator.
_Avoid_: Channel video, feed entry

**Listening History**:
The reverse-chronological log of recently played **Tracks** (capped at 60 entries), paired with per-track resume positions and daily listening totals over the last 7 days.
_Avoid_: Recent list, audit log

**JSON Backup**:
A portable JSON snapshot of the user's `localStorage` **Playlists**, **Queue**, **Channel Subscriptions**, **Listening History**, and resume positions exported from Settings and restored via merge or full replacement.
_Avoid_: Cloud save, Drive Backup

### Appearance & Workspace

**Nocturnal Dimmer**:
An automatic or forced low-glare dark-mode veil and Pure OLED black background schedule governed by the device clock to protect the listener's eyes at night.
_Avoid_: Night filter, dark overlay

**Workspace Split**:
The resizable two-column layout used on desktop and landscape mobile devices, pairing the primary player on the left with the active library workspace (**Queue**, **Channel Subscriptions**, **Playlists**, or **Listening History**) on the right.
_Avoid_: Dual pane, sidebar mode
