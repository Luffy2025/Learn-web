-- Update 26: seasonal picture frames
--
-- Account → Settings → Seasonal theme can put a frame on your profile
-- picture: Christmas, Halloween, Easter, Valentine's or New Year. This
-- lets the database keep them (and everyone see them). The rest of the
-- themes (colours, background, logo, messages) work without it.
-- Run it after update 25. Safe to run more than once.

alter table profiles drop constraint if exists profiles_frame_check;
alter table profiles add constraint profiles_frame_check
  check (frame in ('', 'sunrise', 'rainbow', 'ocean', 'forest', 'candy', 'fire', 'gold', 'galaxy', 'sparkle', 'shimmer', 'spin',
    'christmas', 'halloween', 'easter', 'valentines', 'newyear'));
