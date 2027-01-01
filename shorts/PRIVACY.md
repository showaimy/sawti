# Scale Vertigo Uploads: privacy policy

Scale Vertigo Uploads is a private tool. It publishes videos to one YouTube channel, [Scale Vertigo](https://www.youtube.com/@scalevertigo), for the owner of that channel. It is not offered to anyone else.

**What it accesses.** With the owner's permission, it uses YouTube API Services to upload videos to the channel, and to read the channel's name, ID and list of uploads. It reads those to confirm it is on the right channel and not posting a video twice. It also reads the channel's view counts and, if the owner allows it, totals from YouTube Analytics: how long videos are watched and at which second viewers leave. It also looks up public figures (title, views, length) of popular videos for children, to learn which ideas work.

**What it stores.** The access token is kept as an encrypted GitHub Actions secret. The ID, link, visibility and publishing time of each uploaded video and those channel totals are saved in this repository. The list of popular public videos is replaced at each look-up, and no history of it is kept. It collects no data about individual viewers.

**Who it shares data with.** Nobody. It runs on GitHub Actions and sends data only to YouTube.

**How to stop it.** The owner can remove its access at any time in [Google security settings](https://security.google.com/settings/security/permissions).

By using it, the owner agrees to the [YouTube Terms of Service](https://www.youtube.com/t/terms). Google's handling of data is described in the [Google Privacy Policy](https://policies.google.com/privacy).

Questions: open an issue in this repository.
