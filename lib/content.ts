/**
 * The wording of the public pages, in one place. The pages and their Markdown copies
 * (lib/publicPages.ts) both read it, so the two cannot drift.
 */

export const MOTTO = "When your roots are deep, there is no reason to fear the wind.";

/** Each fixed page's title and description, used by the page, its share card and llms.txt. */
export const META = {
  "/": {
    title: "Custom Wood Furniture in Fort Lauderdale | Encore Woodworx",
    description:
      "Custom epoxy river tables, live-edge furniture, barn doors and countertops, handmade in Fort Lauderdale. Delivered locally. Ask me for a quote.",
  },
  "/services": {
    title: "Custom Woodwork Services in Fort Lauderdale | Encore Woodworx",
    description:
      "Custom wood and steel work, from dining tables to stair railings, made in Fort Lauderdale for South Florida homes and businesses. Send me your idea.",
  },
  "/shop": {
    title: "Handmade Wood Furniture and Decor | Encore Woodworx",
    description:
      "Handmade wood furniture and decor from a Fort Lauderdale workshop. Browse the pieces and buy through Etsy, with shipping across the US.",
  },
  "/shop-tips": {
    title: "Woodworking Shop Tips | Encore Woodworx",
    description:
      "Notes from a Fort Lauderdale woodshop on tools, finishes and caring for handmade wood furniture.",
  },
  "/contact": {
    title: "Custom Woodwork Quote in Fort Lauderdale | Encore Woodworx",
    description:
      "Tell me what you want built. I deliver around Fort Lauderdale and ship across the US through Etsy. I answer every message.",
  },
  "/basket": {
    title: "Your Custom Project Quote | Encore Woodworx",
    description:
      "Collect the custom wood pieces you like and send them to my Fort Lauderdale shop as one quote request.",
  },
  "/live-blended": {
    title: "The Story Behind the Stad Step-Dad Tees | Encore Woodworx",
    description:
      "Why a Fort Lauderdale woodshop sells step-dad tees: the story behind the word Stad and the Live Blended side project.",
  },
} as const;

export const postTitle = (title: string) => `${title} | Encore Woodworx`;

export const HOME = {
  eyebrow: "Artisan Wooden Creations",
  heading: "Handcrafted wood furniture from Fort Lauderdale, for your home or business.",
  intro:
    "One workshop. One pair of hands. Every piece milled, joined, and finished by hand — built to be passed down.",
  storyTitle: "One shop, one pair of hands.",
  storyIntro:
    "What started as weekend projects became a shop where craft and a little stubbornness about doing things right live under one roof.",
  story: [
    {
      title: "Crafted Pieces",
      body:
        "Encore Woodworx is a one-person shop with a wide range of skillsets — from blacksmithing to fine carpentry. If you can dream it up, I will create it for you. Epoxy tables, sliding barn doors, live-edge desks, countertops, organizational items… check out some of my past work or reach out for a custom job.",
    },
    {
      title: "Beyond a Store",
      body:
        "I'm a maker first. I'm always on hand to talk through wood species, joinery, finishing schedules, and how to make a piece live in your space. I also offer custom design services specializing in farmhouse and coastal décor.",
    },
    {
      title: "Meet the Maker",
      body:
        "I'm a maker and an artist, just like you. Send me a picture of your finished project and feedback on how the materials worked for you — your work could be in my next gallery show.",
    },
  ],
  craftsTitle: "If you can dream it, I'll build it.",
  craftsIntro:
    "A short list of the pieces I make most often. Don't see yours? That just means I haven't built it yet.",
  crafts: [
    {
      title: "Epoxy River Tables",
      description:
        "Live-edge slabs married to deep-pour epoxy in custom colors. Centerpiece dining tables, conference tables, bar tops.",
    },
    {
      title: "Live-Edge Furniture",
      description:
        "Desks, benches, consoles and headboards milled from locally sourced slabs — every grain pattern unrepeatable.",
    },
    {
      title: "Sliding Barn Doors",
      description:
        "Hand-built doors with blacksmithed hardware. Reclaimed, painted, or stained to match your space.",
    },
    {
      title: "Custom Countertops",
      description:
        "Butcher block, live-edge, end-grain, or epoxy-sealed kitchen and bar surfaces, finished food-safe.",
    },
    {
      title: "Stair & Steel Railings",
      description:
        "Wood-and-steel railings welded and finished in-house — modern industrial or rustic farmhouse.",
    },
    {
      title: "Organizational Pieces",
      description:
        "Built-ins, shelving, mudroom benches, and storage that earns its place — designed around how you actually live.",
    },
  ],
  stepsTitle: "Sketch to delivery, in four steps.",
  steps: [
    {
      n: "01",
      t: "Conversation",
      d: "Tell us what you have in mind — a Pinterest board, a rough sketch, or just dimensions. We talk through wood, finish, and budget together.",
    },
    {
      n: "02",
      t: "Design & Quote",
      d: "I draft the piece, pick the slab or stock, and send a fixed quote with timeline. No surprises later.",
    },
    {
      n: "03",
      t: "Build",
      d: "Milling, joinery, finishing — done by hand in my shop. I share progress photos along the way.",
    },
    {
      n: "04",
      t: "Delivery & Install",
      d: "I deliver locally and can install built-ins, doors, and railings. The piece is yours, finished and ready.",
    },
  ],
};

export const SERVICES_PAGE = {
  eyebrow: "Artisanal Woodcrafts",
  heading: "Custom woodwork in Fort Lauderdale, made for the way you live.",
  intro:
    "There are very few things I won't take on. If you have an idea you want to bring to life, I'd love to help. Custom tables, desks, wood or steel stair railings, epoxy river tables, live-edge furniture, lamps — give me a call to talk through what you're thinking.",
  listTitle: "Eight things I do most — and a hundred I don’t list.",
  listIntro:
    "Every project is a conversation. Start with one of these or bring me something I've never tried.",
  ctaTitle: "Have an idea? Let's sketch it out.",
  ctaBody:
    "Send me a few details — wood, dimensions, where it'll live — and I'll come back with options and a quote.",
};

export const SHOP_PAGE = {
  heading: "In the workshop right now.",
  intro:
    "Every piece is hand-built in my workshop. Browse the current catalogue below — click through any piece for the full story.",
  extrasIntro:
    'The "Stad" tees come from a side project of mine — Live Blended. There\'s a story behind why a wood shop sells these.',
};

export const PRODUCT = {
  madeToOrder: {
    title: "How “Add to Project” works",
    points: [
      "Add as many pieces as you're considering — no commitment",
      "Send the whole list as one inquiry; I reply with options & a quote",
      "Final order goes through Etsy for secure checkout & buyer protection",
    ],
  },
  readyToShip: {
    title: "Why checkout on Etsy?",
    points: [
      "Secure payments & buyer protection",
      "Real reviews from past customers",
      "Tracked shipping straight from the workshop",
    ],
  },
};

export const TIPS_PAGE = {
  heading: "Shop tips, tool reviews, and lessons from the bench.",
  intro:
    "Practical advice on tools, finishes, and the small habits that make a piece last. Written between projects, never on a deadline.",
};

export const CONTACT_PAGE = {
  heading: "Tell me what you have in mind.",
  intro:
    "Sketch, Pinterest board, or three sentences. I’ll come back with wood options, a quote, and a timeline. I answer every message.",
  reply: "I typically reply within one business day.",
  hours: [
    { days: "Monday – Friday", time: "10am – 7pm" },
    { days: "Saturday", time: "10am – 6pm" },
    { days: "Sunday", time: "10am – 6pm" },
  ],
  city: "Fort Lauderdale, Florida.",
  delivery: "I deliver locally and ship anywhere in the US through Etsy.",
  purchases:
    "Existing items in the shop are best ordered through Etsy — secure checkout, buyer protection, real reviews.",
};

export const BASKET_PAGE = {
  heading: "Build your project, then send it.",
  intro:
    "Custom pieces are quoted together — wood, dimensions, and finish all get cleaner answers when I see the whole project at once.",
  steps: [
    {
      n: "01",
      t: "You add pieces",
      d: "Browse the shop and add any made-to-order piece. No commitment, no checkout yet.",
    },
    {
      n: "02",
      t: "We quote together",
      d: "Send your project. I come back with a tailored quote — wood, dimensions, finish, lead time.",
    },
    {
      n: "03",
      t: "Order through Etsy",
      d: "Once the details are settled, I send a custom Etsy invoice. Secure checkout, buyer protection, tracked shipping.",
    },
  ],
};

export const BLENDED = {
  heading: "Why a woodshop is selling t-shirts.",
  storyLead:
    "I was a stepdad struggling with my place in my new step-relationship with my new stepson. He also struggled with who this strange guy was in his house.",
  /** Inline HTML: rendered as is on the page, converted for the Markdown copy. */
  story: [
    "One day I was in a situation where I needed to discipline him and he called me by my first name. I felt powerless. It was that moment I knew I had to define the relationship for both of us.",
    'After rattling off all the formal names — sir, Mr. Flora, etc. — we landed on <strong class="text-[color:var(--accent-deep)]">“Stad.”</strong> A mashup of <em>step</em> and <em>dad</em> that still sounds and feels respectful.',
    "Now my stepson has a better understanding of who I am, I feel like I’m a part of the family, and his biological dad knows I’m not trying to take his place. It turned out to be killing three birds with one stone — and it continues to work for us today, eighteen years later.",
  ],
  signature: "— Dino Flora, Encore Woodworx & Live Blended",
  why: [
    {
      t: "Recognition",
      b: "A specific term gives clarity to a role that&apos;s real but unnamed. It acknowledges the daily contributions a stepdad or stepmom actually makes.",
    },
    {
      t: "Less stigma",
      b: "Naming the role helps reduce the negative stereotypes that hover around &ldquo;step-anything.&rdquo; It promotes a more positive, inclusive family dynamic.",
    },
    {
      t: "Easier conversations",
      b: "When everyone — bio dad, stepdad, kid, grandparents — has the same vocabulary, the conversations get clearer and the relationships get stronger.",
    },
  ],
};
