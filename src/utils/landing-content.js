// Texts of the public pages (chantier 8), in a plain module so the
// translation guard (tests/i18n.test.mjs) checks them too.
export const PUBLIC_LINKS = [
  { to: '/decouvrir', label: 'Découvrir VAUDAX' },
  { to: '/installer', label: 'Installer sur ton téléphone' },
  { to: '/confidentialite', label: 'Confidentialité' },
  { to: '/conditions', label: 'Conditions d’utilisation' },
  { to: '/accessibilite', label: 'Accessibilité' },
];
export const PILLARS = [
  { icon: 'habits', color: 'var(--domain-habits)', title: 'Habitudes', text: 'Des routines simples à cocher chaque matin, des séries motivantes et des jours joker pour garder le rythme sans culpabiliser.' },
  { icon: 'health', color: 'var(--domain-health)', title: 'Santé & énergie', text: 'Sommeil, check-in du matin, sport, hydratation, médicaments avec rappels et fiche d’urgence au même endroit.' },
  { icon: 'learn', color: 'var(--domain-learning)', title: 'Études & lectures', text: 'Cours, emploi du temps, révisions espacées et suivi de tes lectures pour avancer régulièrement, si tu en as besoin.' },
];
export const FOR_WHOM = [
  'Un étudiant qui veut organiser ses cours, ses révisions et son rythme de sommeil.',
  'Une personne active qui veut tenir ses habitudes, faire du sport et suivre son énergie.',
  'Un parent ou un aidant qui pense aux rendez-vous et aux traitements du quotidien.',
  'Toute personne qui veut un outil calme, lisible en grands caractères et sans publicité.',
];
export const PROMISES = [
  { icon: 'type', text: 'Lisible par tous : texte agrandi, contraste fort, mode Simple sans jargon.' },
  { icon: 'undo', text: 'Rien n’est définitif : tout se corrige, même un jour passé, et une suppression s’annule.' },
  { icon: 'phone', text: 'Sur téléphone et ordinateur, même hors connexion ; tout se retrouve sur chaque appareil avec un compte.' },
  { icon: 'shield', text: 'Tes données restent à toi : pas de publicité, pas de revente, export et suppression à tout moment.' },
];
// Installation guide: one list of steps per system.
export const INSTALL_STEPS = {
  iphone: [
    'Ouvre VAUDAX dans Safari (pas dans une autre application).',
    'Touche le bouton Partager : le carré avec une flèche vers le haut, en bas de l’écran.',
    'Fais défiler et touche « Sur l’écran d’accueil ».',
    'Touche « Ajouter » : l’icône VAUDAX apparaît avec tes autres applications.',
    'Ouvre VAUDAX depuis cette icône, puis active les notifications dans Paramètres pour recevoir les rappels.',
  ],
  android: [
    'Ouvre VAUDAX dans Chrome.',
    'Touche le menu ⋮ en haut à droite.',
    'Touche « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    'Confirme : l’icône VAUDAX apparaît avec tes autres applications.',
    'Appuie longtemps sur l’icône pour ouvrir directement la fiche d’urgence ou les médicaments du jour.',
  ],
  computer: [
    'Ouvre VAUDAX dans Chrome ou Edge.',
    'Clique sur l’icône d’installation à droite de la barre d’adresse (un écran avec une flèche).',
    'Clique sur « Installer » : VAUDAX s’ouvre dans sa propre fenêtre.',
  ],
};
