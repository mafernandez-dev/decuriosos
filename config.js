/* config.js — solo lo que usa el admin: marca y Supabase.
   La clave publicable puede estar en el navegador; nunca sb_secret_. */
window.QPS_CONFIG = {
  brand: {
    name: 'DeCuriosos',
    logo: 'img/logos/chispa.svg',
    domain: 'https://www.decuriosos.com'
  },
  supabase: {
    enabled: true,
    url: 'https://dgiqjyjzgdwjflcbowlz.supabase.co',
    publishableKey: 'sb_publishable_kxl6JRZYBKEyYNPHlaJIKA_JZPo5vKK'
  }
};
