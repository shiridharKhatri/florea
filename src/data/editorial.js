import { slugify } from './flowers.js'
export const journal = [
  [
    'A loose hand-tied bouquet',
    'studio',
    'Start with a stem that has a little movement. A curve gives you something to follow as you turn the bunch.',
    'Hold the flowers loosely at their narrowest point. Lay each new stem diagonally over the last, turning the bunch a quarter turn as you go. The stems should fan out below your grip.',
    'Look in a mirror before tying. A small gap beside the largest flower is often what lets you see its outline. Bind once, trim the ends and give the flowers a drink.',
  ],
  [
    'The quiet life of a peony',
    'peony',
    'The bud can look almost too small for the flower it holds. Its first loose petal hints at the space it will need tomorrow.',
    'Give each head room to expand. In a vase with several peonies, turn the widest blooms out and let the tighter ones sit a little higher.',
    'As petals begin to fall, lift out the oldest stems. A single late bud can make a beautiful last arrangement in a smaller vessel.',
  ],
  [
    'The colour of an evening',
    'dahlia',
    'At dusk a burgundy dahlia can look almost black. A pale flower next to it keeps its edges visible.',
    'Pair dark centres with ivory and add a midpoint, such as dusty pink. Try the combination by the window, then again under the light where it will actually sit.',
    'Repeat the deepest shade in the ribbon. A narrow line of colour below the binding point draws the eye through the whole arrangement.',
  ],
  [
    'Choosing a vase',
    'tulip',
    'Start with the opening. A narrow neck gathers the stems, while a broad bowl lets them find their own angles.',
    'Set the empty vase beside the flowers before making a cut. Trim a little at a time, testing the lowest leaves against the waterline.',
    'For a dinner table, sit down opposite the arrangement. If you have to lean around it, divide the flowers between shorter vessels.',
  ],
  [
    'What to write on the card',
    'letters-to-you',
    'A good card often begins with a small memory. Name the place, the weather or the thing they said that stayed with you.',
    'Write as you would speak. “I still think about the tea we shared on your balcony” can carry a whole friendship in one line.',
    'Leave space for your name. When flowers travel to a shared home, a signature helps the right person find the message.',
  ],
  [
    'Silver in the green',
    'eucalyptus',
    'Look under a eucalyptus leaf. A small turn of the stem changes how the light catches its surface.',
    'Keep a longer branch on one side of a loose bouquet and use a shorter echo across the centre. The eye will connect the two.',
    'Let a few leaves extend past the flowers. Trim any foliage below the waterline before the arrangement goes into its vase.',
  ],
  [
    'A table in sunlight',
    'golden-afternoon',
    'Sunflowers have a strong front and a quieter back. That makes them a useful starting point for a table seen from both sides.',
    'Work in pairs facing opposite directions. Stagger their heights so that the larger disks do not meet edge to edge.',
    'Repeat the yellows in smaller marigolds. Move the finished piece away from direct heat before guests arrive.',
  ],
  [
    'An arrangement in white',
    'anemone',
    'White flowers are rarely the same white. Look for the green near a stem, the cream at a petal edge and the cool shadows inside a fold.',
    'Place a smooth calla beside a frilled carnation. Keeping the palette narrow makes those differences much easier to see.',
    'Finish with a few small dark centres. Anemones provide contrast without pulling the composition into a second colour.',
  ],
].map(([title, image, ...paragraphs]) => ({ title, image, paragraphs, id: slugify(title) }))
export const pages = {
  about: [
    'Our studio',
    'Flowers, made personal.',
    'At the FLOREA worktable, we begin with the person receiving the flowers. An unruly bunch of cosmos for an old friend. A single garden rose for the desk across the room.',
    'We build the outline with foliage, turn the stems in the hand, then tie them where they naturally meet. You can follow those same steps in the bouquet builder.',
  ],
  weddings: [
    'Wedding flowers',
    'A palette for the whole day.',
    'Start with a bridal bouquet and carry two or three of its flowers through the ceremony arrangements. For the tables, keep the stems low and leave room for conversation.',
    'Prepare your date, city, table count and favourite saved design. Use our contact page to draft a brief. This demonstration cannot reserve a date.',
  ],
  corporate: [
    'Flowers for work',
    'Arrangements that fit the room.',
    'A sculptural calla arrangement suits a narrow reception desk. Low clusters work well in meeting rooms, while one generous seasonal bunch can mark a team milestone.',
    'For a recurring display, note the position of air vents, available light, vase dimensions and preferred refresh day. Draft an enquiry with these details.',
  ],
  'flower-care': [
    'Flower care',
    'A little attention each morning.',
    'Unwrap carefully and put the stems in a clean vase of fresh water. Remove leaves below the waterline and trim the base of each stem with clean, sharp snips.',
    'Refresh the water daily. Wash the vase and trim any soft ends. Keep flowers away from direct sun and hot appliances. Remove spent stems as the arrangement changes.',
  ],
  privacy: [
    'Privacy',
    'Your demonstration data stays here.',
    'The bag, favourites, local profile, newsletter preference, shop settings, saved designs and order details use browser storage on this device. Anyone with access to this browser can view them, including on the florist page. Use sample details only.',
    'Design links include the arrangement and its card text in the URL fragment. Treat the link as public once shared. Clear site data in your browser to remove local records. Hosting providers may log page requests.',
  ],
  terms: [
    'Terms of use',
    'An illustrative storefront.',
    'FLOREA is a demonstration. Prices, stock, studio details, delivery fees and dates are examples. Placing a demo order creates a local record only. It does not authorise payment, create a purchase or arrange delivery.',
    'Flower colours and proportions vary with display and preview quality. Saved designs belong to the current browser and can be lost if storage is cleared. Please avoid entering confidential information.',
  ],
}
export const faq = [
  [
    'Can I change a signature bouquet?',
    'Yes. Choose Customise this bouquet on its product page to load every stem, the wrap and the ribbon.',
  ],
  [
    'How is the price calculated?',
    'Each stem has a sample price. Arranging depends on the size, then wrap, ribbon, card and extras are added. Delivery is calculated separately.',
  ],
  [
    'Does checkout take payment?',
    'No. All four payment choices demonstrate the flow without collecting credentials.',
  ],
  [
    'Where are my saved designs?',
    'Open Saved bouquets from your profile in this browser. A shared link also lets you open a copy on another device.',
  ],
  [
    'Can I send flowers anonymously?',
    'Choose Hide sender on the gift at checkout. The demonstration florist still sees customer details.',
  ],
  [
    'Can I shop without 3D?',
    'Yes. The stem list, customisation controls and bag still work in the still preview.',
  ],
]
