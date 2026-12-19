import './ui/styles.css';
import BUNDLED_ASSETS from './assets/assets.json';
import { bootApp } from './ui/app.js';

// Override splashes, cards, battlefield, and currency icons with native full-HD files in public/art/
const HD_ASSETS = {
  ...BUNDLED_ASSETS,
  bg_giza: './art/bg_giza.jpg',
  splash_ra: './art/splash_ra.jpg',
  splash_anubis: './art/splash_anubis.jpg',
  splash_medjay: './art/splash_medjay.jpg',
  splash_lotus: './art/splash_lotus.jpg',
  splash_weapons: './art/splash_weapons.jpg',
  splash_scrolls: './art/splash_scrolls.jpg',
  card_medjay: './art/card_medjay.jpg',
  card_lotus: './art/card_lotus.jpg',
  card_bastet: './art/card_bastet.jpg',
  card_anubis: './art/card_anubis.jpg',
  card_horus: './art/card_horus.jpg',
  card_ra: './art/card_ra.jpg',
  ico_gold: './art/ico_gold.webp',
  ico_ankh: './art/ico_ankh.webp',
  ico_dust: './art/ico_dust.webp',
  ico_scarab: './art/ico_scarab.webp',
};

bootApp(HD_ASSETS);
