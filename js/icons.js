// The icons, drawn for this app on a 24 by 24 grid. js/pdf.js draws the same elements in the PDF:
// <path> with the commands M L H V C S Z, <circle>, and <rect> with rounded corners.

const ICONS = {
  // contact details
  location: '<path d="M12 21C7.5 16.4 5 13 5 9.8C5 5.9 8.1 3 12 3S19 5.9 19 9.8C19 13 16.5 16.4 12 21Z"/><circle cx="12" cy="9.8" r="2.5"/>',
  phone: '<rect x="6.8" y="2.5" width="10.4" height="19" rx="2.2"/><path d="M10.8 18.4H13.2"/>',
  email: '<rect x="2.8" y="5" width="18.4" height="14" rx="2"/><path d="M3.6 6.4L12 13L20.4 6.4"/>',
  linkedin: '<circle cx="6" cy="12" r="2.6"/><circle cx="17.6" cy="5.8" r="2.6"/><circle cx="17.6" cy="18.2" r="2.6"/><path d="M8.3 10.8L15.3 7M8.3 13.2L15.3 17"/>',
  website: '<circle cx="12" cy="12" r="9"/><path d="M3 12H21M12 3C9.3 5.6 8 8.6 8 12S9.3 18.4 12 21C14.7 18.4 16 15.4 16 12S14.7 5.6 12 3Z"/>',
  birthDate: '<rect x="3.4" y="5" width="17.2" height="15.6" rx="2"/><path d="M3.4 10H20.6M8 2.8V6.8M16 2.8V6.8"/>',
  // sections, by kind
  contact: '<rect x="2.8" y="5" width="18.4" height="14" rx="2"/><circle cx="8.6" cy="10.4" r="1.9"/><path d="M5.6 15.8C5.9 14 7 13.2 8.6 13.2S11.3 14 11.6 15.8M14.8 10H18.2M14.8 13.8H18.2"/>',
  summary: '<circle cx="12" cy="7.8" r="4"/><path d="M4 20.4C4.6 16.4 7.6 14.6 12 14.6S19.4 16.4 20 20.4"/>',
  experience: '<rect x="2.8" y="7.4" width="18.4" height="12.6" rx="2"/><path d="M8.6 7.4V5.6C8.6 4.7 9.3 4 10.2 4H13.8C14.7 4 15.4 4.7 15.4 5.6V7.4M2.8 13H21.2M12 12V14.4"/>',
  education: '<path d="M12 4.4L2.4 9.2L12 14L21.6 9.2ZM6.4 11.4V16C7.8 17.9 9.7 18.8 12 18.8S16.2 17.9 17.6 16V11.4M21.6 9.2V15.4"/>',
  courses: '<circle cx="12" cy="8.8" r="5.6"/><path d="M8.6 13.4L7.2 21.2L12 18.4L16.8 21.2L15.4 13.4"/>',
  skills: '<path d="M3.4 6.6L5.6 8.8L9.6 4.4M13 6.6H20.6M3.4 16.6L5.6 18.8L9.6 14.4M13 16.6H20.6"/>',
  languages: '<path d="M5.4 3.6H14.4C15.8 3.6 17 4.8 17 6.2V10.2C17 11.6 15.8 12.8 14.4 12.8H9.2L5.6 16V12.8H5.4C4 12.8 2.8 11.6 2.8 10.2V6.2C2.8 4.8 4 3.6 5.4 3.6ZM20 9.4C20.8 9.8 21.2 10.5 21.2 11.4V15.2C21.2 16.5 20.2 17.5 18.8 17.6V20.6L15.2 17.6H11.8"/>',
  interests: '<path d="M12 20.4C6 16 3 12.8 3 9C3 6.2 5.1 4.2 7.7 4.2C9.5 4.2 11.1 5.2 12 6.8C12.9 5.2 14.5 4.2 16.3 4.2C18.9 4.2 21 6.2 21 9C21 12.8 18 16 12 20.4Z"/>',
  text: '<path d="M4 6H20M4 12H20M4 18H13"/>',
  entries: '<circle cx="12" cy="12" r="9"/><path d="M12 6.8V12L15.6 14.2"/>',
  list: '<circle cx="4.6" cy="6" r="1.1"/><circle cx="4.6" cy="12" r="1.1"/><circle cx="4.6" cy="18" r="1.1"/><path d="M9.4 6H20M9.4 12H20M9.4 18H20"/>',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name] || ICONS.text;
  return svg;
}
