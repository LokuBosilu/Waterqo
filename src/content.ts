import raw from '../shared/projects.json';
import type { Project } from '../shared/pool';
export const PROJECTS = raw as unknown as Project[];
export const PHONE = '+94 71 116 8155', PHONE2 = '+94 77 808 7883';

/** The build, in the order it happens. Photos are from Waterqo's own sites. */
export const STEPS = [
  { t: 'First, a site visit', p: 'Waterqo comes to see the land before drawing anything. You talk about what you want, your budget and your dates.', img: 'talk', alt: 'Two men from Waterqo looking over papers in the office' },
  { t: 'You see it in 3D, then the digging starts', p: 'You get a 3D model of your pool to walk through. When you are happy with it, the ground is opened to size.', img: 'dig', alt: 'A tape measure on a heap of dug earth beside a pipe' },
  { t: 'Steel and pipes', p: 'A net of steel bars holds the pool together. The pipes go in now too, because soon they will be out of reach.', img: 'steel', alt: 'Two workers tying steel bars on the floor of a new pool' },
  { t: 'Concrete', p: 'The shell is cast around the steel. It has a serious job: a 30 × 15 ft pool holds about 54 tonnes of water.', img: null, alt: '' },
  { t: 'Tile by tile', p: 'Glass mosaic, wall tile, Sukabumi stone or slate. The tile decides the colour of your water, so choose it with care.', img: 'tiling', alt: 'A worker finishing blue mosaic tiles at the edge of a pool' },
  { t: 'Water in', p: 'Water spills over the edge into the channel, goes through the pump and filter, and comes back clean.', img: 'pumproom', alt: 'Pumps and a sand filter in the pump room at Ad Sign Pools, Batapola' },
  { t: 'Your first evening', p: 'The lights come on and the job is done. After that, the same team does the servicing and repairs.', img: null, alt: '' },
] as const;

export const EQUIPMENT = [
  { id: 'pump4', name: 'E-Power pump, 4 hp', note: '220V / 50Hz', use: 'Moves the water in larger pools' },
  { id: 'pump2', name: 'Centrifugal pump, 2 hp', note: '220V / 50Hz', use: 'Everyday circulation' },
  { id: 'filter40', name: 'Top mount sand filter, 40"', note: '2" valve', use: 'Cleans the water in larger pools' },
  { id: 'filter32', name: 'Top mount sand filter, 32"', note: '2" valve', use: 'For medium-sized pools' },
  { id: 'suction', name: 'Suction fitting, 1.5"', note: '', use: 'Draws water out to the pump' },
  { id: 'cover', name: 'Suction fitting cover', note: '', use: 'Keeps the suction point safe' },
  { id: 'drain', name: 'Main drain cover, 7½"', note: '', use: 'Sits on the pool floor' },
  { id: 'vachead', name: 'Aluminium vacuum head, 18"', note: '50 mm connection', use: 'Cleans the pool floor' },
  { id: 'hose', name: 'Vacuum hose, 38 mm × 15 m', note: '', use: 'Joins the vacuum head to the pump' },
] as const;

export const REVIEWS = [
  { who: 'Airport Villa, Katunayake', q: 'Our home swimming pool was constructed by this company. Dammika and Pradeep did a wonderful job. I must say specially the after sales service is more than we expected.' },
  { who: 'Ravini Adhihetty', q: 'One of the most dedicated and quality and cost effective businesses I have seen.' },
  { who: 'Udara Perera', q: 'Good quality work also finished on time. See you soon with the next project.' },
  { who: 'Dhanushka Hapudeniya', q: 'I admire their high quality, trustworthy and professional service.' },
  { who: 'Haritha Weerasinghe', q: 'Great work, quick and friendly.' },
] as const;

export const FAQ = [
  { q: 'How much will my pool cost?', a: 'Every pool is quoted on its own, after a site visit. The price depends on the size, the type of pool, the tile, the ground and the filter system. Send your design from this page and Waterqo can start from real numbers.' },
  { q: 'Do you only work around Colombo?', a: 'No. The finished pools on this page are in Trincomalee, Kandy, Sigiriya, Kataragama, Weligama, Negombo and many other places.' },
  { q: 'Overflow or skimmer: which one should I pick?', a: 'An overflow pool keeps the water level with the deck and cleans the whole surface all the time. A skimmer pool sits a little lower and uses openings in the wall. Try both in the designer above to see the difference.' },
  { q: 'How do I know if my pool is leaking?', a: 'Watch for a water level that keeps dropping, wet or soft ground near the pool, a higher water bill, or water that is hard to keep balanced. Waterqo finds and repairs leaks.' },
  { q: 'Can a cracked pool be repaired?', a: 'Often, yes. Cracks can come from ground that settles, heat, or a problem in the structure. Many can be filled with epoxy or another suitable material once the cause is known.' },
  { q: 'How often should Jacuzzi water be changed?', a: 'Drain and refill it every 3 to 4 months, depending on how much you use it. Test the water regularly in between.' },
] as const;
