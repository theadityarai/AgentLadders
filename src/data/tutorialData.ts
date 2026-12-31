import React from 'react';
import {
  HomeIcon,
  UsersIcon,
  BuildingIcon,
  MapPinIcon,
  BriefcaseIcon,
  FileTextIcon,
  ReceiptIcon,
  CheckSquareIcon,
  MessageCircleIcon,
  SettingsIcon,
  ShareIcon
} from '@/components/icons/NavIcons';

// ─── Interfaces ──────────────────────────────────────────────────────────────

export interface Hotspot {
  id: number;
  x: number;
  y: number;
  title: string;
  description: string;
  actionHint: string;
}

export interface StepItem {
  number: number;
  title: string;
  action: string;
  result: string;
  exactFieldOrButton: string;
  sampleInput: string;
  proTip: string;
  hotspotIndex: number;
}

export interface IconLegendItem {
  symbol: string;
  name: string;
  colorNote: string;
  whatItMeans: string;
  whatHappensWhenClicked: string;
}

export interface ModalShowcaseItem {
  modalTitle: string;
  triggerButton: string;
  purpose: string;
  actionType: 'create' | 'edit';
  screenshotUrl?: string;
  stepByStep: string[];
  keyFields: { fieldName: string; inputType: string; guidance: string }[];
  operatorTip: string;
}

export interface ModuleTutorial {
  id: string;
  name: string;
  shortName: string;
  category: 'core' | 'operations' | 'admin';
  icon: React.ComponentType<{ size?: number; color?: string; style?: React.CSSProperties }>;
  url: string;
  screenshotUrl: string;
  badge: string;
  badgeColor: string;
  reraComplianceTag: string;
  primaryGoal: string;
  frequency: string;
  targetRole: string;
  closingImpact: string;
  tagline: string;
  overview: string;
  whenToUse: string[];
  iconLegend: IconLegendItem[];
  steps: StepItem[];
  keyControls: {
    name: string;
    type: 'button' | 'filter' | 'toggle' | 'export';
    description: string;
    bestPractice: string;
  }[];
  modalShowcase: ModalShowcaseItem[];
  whatsAppVault: {
    title: string;
    useCase: string;
    hinglishScript: string;
    englishScript: string;
  }[];
  closingTactics: {
    proTip: string;
    legalTrapToAvoid: string;
    statOrMetric: string;
  };
  mockPreview: {
    windowTitle: string;
    subtitle: string;
    stats: { label: string; value: string; color: string }[];
    hotspots: Hotspot[];
  };
}

// ─── Complete Beginner-Friendly Guide (Every Screen, Icon, Button & Modal) ──

export const MODULE_TUTORIALS: ModuleTutorial[] = [
  // ── 1. TODAY DASHBOARD ──────────────────────────────────────────────────────
  {
    id: 'today',
    name: 'Today Screen (Your Morning Home Page)',
    shortName: 'Today (Home)',
    category: 'core',
    icon: HomeIcon,
    url: '/dashboard',
    screenshotUrl: '/images/tutorials/today.png',
    badge: 'START HERE EVERY MORNING',
    badgeColor: '#059669',
    reraComplianceTag: 'Open Every Morning First',
    primaryGoal: 'See today’s calls, visits, pending tasks, and open deals in one clear picture.',
    frequency: 'Every morning at 9:30 AM and evening at 6:30 PM',
    targetRole: 'Every Broker, Junior Agent & Agency Owner',
    closingImpact: 'Calling a buyer within 15 minutes makes them 8x more likely to visit.',
    tagline: 'One simple home page showing what to do right now.',
    overview:
      'Think of "Today" like your morning diary. When you open AgentLadders, you do not have to search ten folders. At the top you see 3 quick green/white buttons (+ Add Inquiry, Add Property, Book Site Visit), 4 big count boxes, and below that your "Today’s Work Queue" listing who to call, what visits are coming up, and which flats are ready to share.',
    whenToUse: [
      'First thing in the morning to see who you need to call back.',
      'In the middle of the day when a client rings — click "+ Add Inquiry" right at the top.',
      'At night to tick "Done" on completed tasks so tomorrow starts clean.'
    ],
    iconLegend: [
      {
        symbol: '➕ + Add Inquiry',
        name: 'Green Button (Top Right)',
        colorNote: 'Solid Emerald Green',
        whatItMeans: 'Creates a new buyer or tenant entry.',
        whatHappensWhenClicked: 'Opens the "Inquiries" page with the Add Inquiry form ready to fill.'
      },
      {
        symbol: '🏢 Add Property',
        name: 'White Button (Top Right)',
        colorNote: 'White with Slate Border',
        whatItMeans: 'Saves a new flat, villa, shop, or plot.',
        whatHappensWhenClicked: 'Opens the "Properties" screen with the Add Property form open.'
      },
      {
        symbol: '📅 Book Site Visit',
        name: 'White Button with Calendar Icon',
        colorNote: 'White with Amber Calendar Icon',
        whatItMeans: 'Fixes a client flat-showing date and time.',
        whatHappensWhenClicked: 'Opens "Site Visits" directly with the Book Visit drawer open.'
      },
      {
        symbol: '✓ Done',
        name: 'Dark Button on Task Row',
        colorNote: 'Dark Navy / Green Check',
        whatItMeans: 'Marks a pending reminder as finished.',
        whatHappensWhenClicked: 'Completes the task immediately and moves it out of overdue.'
      },
      {
        symbol: '🔗 Share',
        name: 'Small Button on Right Card',
        colorNote: 'Light Gray Pill',
        whatItMeans: 'Sends a flat brochure link to any client.',
        whatHappensWhenClicked: 'Opens the Share popup to send via WhatsApp, Email, or Copy Link.'
      },
      {
        symbol: '🔔 Bell Icon (Top Bar)',
        name: 'Notification Bell',
        colorNote: 'Red Number Badge',
        whatItMeans: 'Shows new alerts, team updates, or public buyer inquiries.',
        whatHappensWhenClicked: 'Drops down your recent alerts list.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Use the 3 Quick Buttons in the Top-Right Corner',
        action: 'Click "+ Add Inquiry" when someone calls looking for a flat, "Add Property" when an owner lists with you, or "Book Site Visit" when a tour time is fixed.',
        exactFieldOrButton: 'Top Right Buttons (+ Add Inquiry / Add Property / Book Site Visit)',
        sampleInput: 'Click "+ Add Inquiry" -> Name: Rahul Sharma, Mobile: 9820045678',
        result: 'Takes you directly into the matching popup form so you never waste time clicking menus.',
        proTip: 'Always save a caller’s phone number within 30 seconds of hanging up.',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Read Your 4 Morning Number Cards',
        action: 'Look across the 4 big white boxes: Active Inquiries, Upcoming Site Visits, Follow-up Tasks (red count = overdue), and Active Pipeline.',
        exactFieldOrButton: '4 Big KPI Cards Below the Greeting',
        sampleInput: 'Active Inquiries: 10 • Follow-up Tasks: 3 overdue • Active Pipeline: 5 deals',
        result: 'Click any of these 4 boxes to jump straight to that full page.',
        proTip: 'Clear red "Overdue" follow-ups first before lunch.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Filter & Clear "Today’s Work Queue"',
        action: 'Click pills "All", "Buyers", "Site Visits", "Tasks", or "Overdue" inside the Work Queue. Or type a quick note in "+ Add Task" bar and press Enter.',
        exactFieldOrButton: 'Today’s Work Queue Filter Pills & Quick Reminder Box',
        sampleInput: 'Type "Call Vikram ji for 1% TDS challan at 5 PM" -> Click + Add Task',
        result: 'Creates a real saved task without opening any extra popup.',
        proTip: 'Use the small search box inside Work Queue to find one client quickly.',
        hotspotIndex: 3
      },
      {
        number: 4,
        title: 'Share Ready Properties from the Right Column',
        action: 'Under "Ready Inventory to Share" on the right, click the "Share" button on any listed flat.',
        exactFieldOrButton: 'Right Side Card ("Ready Inventory to Share" -> Share Button)',
        sampleInput: 'Click Share on "4 BHK Sea-Facing Flat, Lodha Park"',
        result: 'Opens the Share window where you pick a buyer or type any new WhatsApp number.',
        proTip: 'Your owner phone number stays 100% hidden when you share from here.',
        hotspotIndex: 4
      }
    ],
    keyControls: [
      {
        name: 'Quick Action Header Buttons',
        type: 'button',
        description: 'Fast 1-click shortcuts to create an Inquiry, Property, or Site Visit.',
        bestPractice: 'Use these 3 buttons whenever a new call comes in.'
      },
      {
        name: 'Quick Reminder Input (+ Add Task)',
        type: 'button',
        description: 'A single-line typing box to save a follow-up in 3 seconds.',
        bestPractice: 'Use it right after every phone call so you never forget a callback.'
      },
      {
        name: 'Deal Stages Strip',
        type: 'filter',
        description: 'Shows how many deals are in Offer, Token Received, Agreement, and Registration.',
        bestPractice: 'Click "Open Board →" to update stages as payments clear.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Add Inquiry Popup (Opened from + Add Inquiry)',
        triggerButton: '+ Add Inquiry (Green Top-Right Button)',
        purpose: 'Save a new buyer or tenant requirement in under 30 seconds.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/today-create.png',
        stepByStep: [
          'Click the green "+ Add Inquiry" button at the top right.',
          'Type Full Name and 10-digit Mobile Number (we automatically warn you if that number already exists!).',
          'Pick Buy or Rent, BHK needed, and Maximum Budget in Rupees.',
          'Click green "Save Inquiry" at the bottom.'
        ],
        keyFields: [
          { fieldName: 'Full Name *', inputType: 'Text Box', guidance: 'Example: Vikram Malhotra' },
          { fieldName: 'Phone (10 Digits) *', inputType: 'Number Box (+91)', guidance: 'Type 10 digits — alerts if duplicate lead exists' },
          { fieldName: 'Budget Max (₹)', inputType: 'Number Box', guidance: 'Example: 95000000 for ₹9.5 Cr' },
          { fieldName: 'Pipeline Status *', inputType: 'Dropdown', guidance: 'Pick "New Inbound" for fresh calls' }
        ],
        operatorTip: 'Never type "+91" manually — the Phone Box already includes +91!'
      }
    ],
    whatsAppVault: [
      {
        title: 'Good Morning Buyer Check-In',
        useCase: 'When checking Today’s Work Queue in the morning',
        hinglishScript: 'Namaste {BuyerName} ji, good morning! Aaj {Locality} mein 2 fresh {BHK} options aaye hain aapke budget ke andar. Kya aaj shaam ya weekend site visit plan karein?',
        englishScript: 'Good morning {BuyerName}! We received 2 fresh {BHK} listings in {Locality} within your budget today. Would you like to see the details or plan a quick visit?'
      }
    ],
    closingTactics: {
      proTip: 'Zero out the red "Overdue" tab before 1:00 PM every day so no buyer goes cold.',
      legalTrapToAvoid: 'Never share raw owner mobile numbers in WhatsApp forwards — always use the Share link.',
      statOrMetric: 'Brokers who follow the Today Work Queue daily close deals 38% faster.'
    },
    mockPreview: {
      windowTitle: 'Today Screen (/dashboard)',
      subtitle: 'Quick Buttons • 4 Number Boxes • Work Queue • Ready Flats',
      stats: [
        { label: 'Active Inquiries', value: '10 Buyers', color: '#059669' },
        { label: 'Work Queue', value: 'All / Overdue', color: '#2563eb' }
      ],
      hotspots: [
        { id: 1, x: 86, y: 16, title: 'Quick Action Buttons', description: 'Add a Buyer, Add a Property, or Book a Visit in 1 click.', actionHint: 'Click green + Add Inquiry button' },
        { id: 2, x: 35, y: 27, title: 'Morning Summary Boxes', description: 'Shows live counts of Inquiries, Visits, Overdue Tasks, and Pipeline.', actionHint: 'Click any card to open that section' },
        { id: 3, x: 32, y: 56, title: 'Today’s Work Queue', description: 'Filter by Buyers, Site Visits, Tasks, or Overdue, or add a quick reminder.', actionHint: 'Click Done when a task finishes' },
        { id: 4, x: 92, y: 74, title: '1-Click Property Share', description: 'Send any ready flat directly on WhatsApp without revealing owner contact.', actionHint: 'Click Share next to a flat' }
      ]
    }
  },

  // ── 2. INQUIRIES (LEADS) ───────────────────────────────────────────────────
  {
    id: 'leads',
    name: 'Inquiries (Buyers & Tenants Book)',
    shortName: 'Inquiries',
    category: 'core',
    icon: UsersIcon,
    url: '/dashboard/leads',
    screenshotUrl: '/images/tutorials/leads.png',
    badge: 'MOST USED PAGE',
    badgeColor: '#2563eb',
    reraComplianceTag: 'Duplicate Number Guard Active',
    primaryGoal: 'Save every buyer or tenant call, see matched properties, and send shortlists on WhatsApp.',
    frequency: 'Use on every incoming phone call or portal lead',
    targetRole: 'All Agents & Tele-Callers',
    closingImpact: 'Sending a curated 3-flat WhatsApp shortlist right after the call doubles visit bookings.',
    tagline: 'Save client requirements, block duplicate phone numbers, and pitch matching flats in 2 clicks.',
    overview:
      'Think of "Inquiries" as your digital client notebook. Every row is one buyer or tenant. It shows their Name, Phone, Buy or Rent tag, BHK, Budget in ₹ Lakhs/Crores, Preferred Localities, and Pipeline Stage. You also get a smart "Send Properties on WhatsApp" button that automatically finds matching flats AND lets you share with the client OR any outside contact.',
    whenToUse: [
      'When a buyer calls from 99acres, MagicBricks, Housing, or WhatsApp.',
      'To check if a phone number already exists before saving a duplicate entry.',
      'To send 2–5 matched flat links on WhatsApp in one clean message.'
    ],
    iconLegend: [
      {
        symbol: '🟢 WhatsApp Icon',
        name: 'Green Chat Bubble Button',
        colorNote: 'Bright WhatsApp Green',
        whatItMeans: 'Opens the Smart Property Picker for this client.',
        whatHappensWhenClicked: 'Shows best matching flats to tick, lets you choose "Share with Client" or "Share with Anyone", edit text, and send on WhatsApp.'
      },
      {
        symbol: '📞 Phone Icon',
        name: 'Call Client Icon',
        colorNote: 'Slate / Blue Outline',
        whatItMeans: 'Dials the buyer directly.',
        whatHappensWhenClicked: 'Starts a phone call on mobile or opens your desktop dialer.'
      },
      {
        symbol: '🕒 Clock Icon',
        name: 'Activity History Button',
        colorNote: 'Gray Outline',
        whatItMeans: 'Shows every change, share, and update on this buyer.',
        whatHappensWhenClicked: 'Slides open the Activity Drawer from the right side.'
      },
      {
        symbol: '✏️ Pencil Icon',
        name: 'Edit Inquiry Button',
        colorNote: 'White with Border',
        whatItMeans: 'Changes budget, preferred areas, notes, or status.',
        whatHappensWhenClicked: 'Opens the Edit Inquiry popup.'
      },
      {
        symbol: '🗑️ Trash Icon',
        name: 'Delete Button',
        colorNote: 'Light Red Box',
        whatItMeans: 'Deletes a fake or mistake entry.',
        whatHappensWhenClicked: 'Asks "Are you sure?" before deleting so you never lose data by accident.'
      },
      {
        symbol: '⚠️ Yellow Duplicate Box',
        name: 'Duplicate Mobile Alert',
        colorNote: 'Amber Box Inside Popup',
        whatItMeans: 'Someone in your team already saved this exact 10-digit number.',
        whatHappensWhenClicked: 'Click "Open Existing" to update the original buyer instead of making two copies.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Click "+ Add Inquiry" When a Buyer Calls',
        action: 'Click the green "+ Add Inquiry" button at the top right. Type their Name and 10-digit Mobile Number.',
        exactFieldOrButton: '+ Add Inquiry (Top Right Green Button)',
        sampleInput: 'Name: Vikram Malhotra • Mobile: 9820045678',
        result: 'If that number is already in your CRM, a yellow warning immediately appears with an "Open Existing" button.',
        proTip: 'Check Buy vs Rent carefully so Rental clients only match For Rent properties.',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Filter by Buy / Rent or Pipeline Stage',
        action: 'Use the top segmented pills (All Inquiries, Buy, Rent) and Status pills below (New Inbound, Contacted, Qualified, Site Visit Scheduled, Negotiation, Won).',
        exactFieldOrButton: 'Filter Bar Pills & Status Badges',
        sampleInput: 'Click "Buy" + "Qualified" to see ready buyers',
        result: 'Instantly shrinks the table to show only the buyers you want to call.',
        proTip: 'Sort by Priority or search any locality like "Worli" in the search box.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Send Matched Properties on WhatsApp (Client OR Anyone)',
        action: 'Click the green WhatsApp icon on a client row. Tick 1 to 5 flats under "Best Match". Notice the two tabs at the top: "Share with [Client]" or "Share with Anyone".',
        exactFieldOrButton: 'Green WhatsApp Button -> "Send Properties" Popup',
        sampleInput: 'Tick 2 flats -> Switch to "Share with Anyone" if sending to client’s spouse or co-broker -> Click "Send on WhatsApp"',
        result: 'Opens WhatsApp with a neat formatted list AND remembers which flats you already sent to this client!',
        proTip: 'Use "Preview or Edit WhatsApp Message" at the bottom of the popup to customize text before sending.',
        hotspotIndex: 3
      },
      {
        number: 4,
        title: 'Update Status Using the Row Pill Dropdown',
        action: 'Right inside any table row, click the colored Status pill (for example "Qualified") and switch it to "Site Visit Scheduled" or "Negotiation".',
        exactFieldOrButton: 'Colored Status Pill Dropdown on Each Row',
        sampleInput: 'Change "New Inbound" -> "Site Visit Scheduled"',
        result: 'Saves automatically in 1 tap without even opening Edit.',
        proTip: 'After saving, book the tour in Site Visits so it shows on your schedule.',
        hotspotIndex: 4
      }
    ],
    keyControls: [
      {
        name: 'Smart WhatsApp Property Picker',
        type: 'button',
        description: 'Shows Best Match properties, Saved with Client history, and "Share with Anyone" phone/email delivery.',
        bestPractice: 'Never send 10 links at once — send 3 best matches so the buyer replies fast.'
      },
      {
        name: 'Duplicate 10-Digit Mobile Shield',
        type: 'toggle',
        description: 'Automatically blocks duplicate buyer phone entries across your agency unless you explicitly tick "Save as separate entry".',
        bestPractice: 'Click "Open Existing" so all notes stay on one client record.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Send Properties on WhatsApp (Client Picker & Share with Anyone)',
        triggerButton: 'Green WhatsApp Icon on Any Inquiry Row',
        purpose: 'Pick matched flats and send them via WhatsApp, Email, or Copy to the buyer OR any custom number.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/leads-whatsapp.png',
        stepByStep: [
          'Click the green WhatsApp icon next to any client.',
          'Keep "Share with [Client Name]" selected, OR click "Share with Anyone" tab to type a different mobile number.',
          'Tick the properties you want to pitch (green "Linked ✓" means already shared before!).',
          'Click "Send on WhatsApp" (or "Copy" / "Email").'
        ],
        keyFields: [
          { fieldName: 'Share with Client / Anyone Tab', inputType: '2-Tab Switch', guidance: 'Send to saved lead OR any spouse/partner/broker number' },
          { fieldName: 'Best Match / Saved Filter Pills', inputType: 'Filter Pills', guidance: 'Shows properties fitting client budget, BHK & locality' },
          { fieldName: 'Preview or Edit Message', inputType: 'Expandable Editor', guidance: 'Edit the WhatsApp greeting or prices before opening WhatsApp' }
        ],
        operatorTip: 'Flats marked "Linked ✓" remember your past shares so you never embarrassingly send the same flat twice!'
      },
      {
        modalTitle: 'Add / Edit Buyer Inquiry Form',
        triggerButton: '+ Add Inquiry (Top Right) or Edit Pencil',
        purpose: 'Capture client name, 10-digit phone, budget, BHK, localities, and status.',
        actionType: 'edit',
        screenshotUrl: '/images/tutorials/modals/leads-create.png',
        stepByStep: [
          'Type Full Name and 10-digit Mobile Number (watch for any yellow duplicate alert).',
          'Choose Buy or Rent, Property Type, BHK, and Max Budget.',
          'Add Preferred Localities (example: Worli, Bandra West) and Status.',
          'Click "Save Inquiry" at the bottom.'
        ],
        keyFields: [
          { fieldName: 'Full Name & Mobile *', inputType: 'Text & +91 Input', guidance: 'Compulsory fields marked with *' },
          { fieldName: 'Source', inputType: 'Dropdown', guidance: 'WhatsApp, 99acres, MagicBricks, Referral, etc.' },
          { fieldName: 'Budget Max (₹)', inputType: 'Number', guidance: 'Automatically formats into Lakhs / Crores on cards' }
        ],
        operatorTip: 'Even if you only know Name + Phone + Budget right now, save it immediately and fill Vastu/notes later.'
      }
    ],
    whatsAppVault: [
      {
        title: 'First Reply to a New Buyer Inquiry',
        useCase: 'Within 5 minutes of saving a new buyer',
        hinglishScript: 'Namaste {BuyerName} ji! Thank you for contacting us regarding a {BHK} in {Locality}. Main abhi aapko top 3 verified options WhatsApp kar raha hoon — please dekhiye aur bataiye kaunsa pasand aaya!',
        englishScript: 'Hello {BuyerName}, thank you for reaching out about a {BHK} in {Locality}! I am sharing 3 handpicked verified options for you right now—let me know which ones you would like to tour.'
      }
    ],
    closingTactics: {
      proTip: 'Always ask buyers: "When are you planning to finalize?" and put that in Urgency so you prioritize real buyers over window-shoppers.',
      legalTrapToAvoid: 'Never promise exact loan approval — always clarify bank sanction depends on client income documents.',
      statOrMetric: 'Leads replied to within 15 minutes convert 4.2x better.'
    },
    mockPreview: {
      windowTitle: 'Inquiries Screen (/dashboard/leads)',
      subtitle: 'Buy/Rent Filters • Duplicate Phone Shield • WhatsApp Property Picker',
      stats: [
        { label: 'Total Inquiries', value: '10 Active', color: '#2563eb' },
        { label: 'WhatsApp Shortlists', value: '1-Click Match', color: '#059669' }
      ],
      hotspots: [
        { id: 1, x: 89, y: 14, title: '+ Add Inquiry Button', description: 'Opens the buyer/tenant form with built-in duplicate phone detection.', actionHint: 'Click to add a new buyer or tenant' },
        { id: 2, x: 35, y: 27, title: 'Buy/Rent & Status Filters', description: 'Quickly view only Buyers, Tenants, Hot leads, or Site Visit Scheduled.', actionHint: 'Click any pill to filter the table' },
        { id: 3, x: 84, y: 49, title: 'WhatsApp Match Picker', description: 'Click the green WhatsApp icon to pick matching flats and send to Client or Anyone.', actionHint: 'Click green WhatsApp icon on a row' },
        { id: 4, x: 64, y: 49, title: '1-Tap Status Changer', description: 'Update buyer stage directly from the table without opening Edit.', actionHint: 'Click the colored status badge' }
      ]
    }
  },

  // ── 3. PROPERTIES ──────────────────────────────────────────────────────────
  {
    id: 'properties',
    name: 'Properties (Your Private & Public Inventory)',
    shortName: 'Properties',
    category: 'core',
    icon: BuildingIcon,
    url: '/dashboard/properties',
    screenshotUrl: '/images/tutorials/properties.png',
    badge: 'PRIVATE VAULT + CLIENT LINKS',
    badgeColor: '#0f766e',
    reraComplianceTag: 'Hides Owner Phone on Client Links',
    primaryGoal: 'Keep every flat, villa, or rental unit organized and share crisp buyer links safely.',
    frequency: 'Use whenever you add a listing, check price/floor/maps, or pitch a client',
    targetRole: 'Listing Agents, Owners & Field Staff',
    closingImpact: 'Clean photo links with carpet area & Google Maps build instant buyer trust without risking owner leakage.',
    tagline: 'Save flat details, rental deposits, maps links, and private key-holder notes safely.',
    overview:
      '"Properties" is your agency’s master flat & plot book. Each property has two halves: Client Information (price, BHK, carpet area, floor/wing, Google Maps link, photos) and Private Broker Vault (owner notes, watchman/key-holder phone). When you share a public `/p/...` link, clients ONLY see the safe details—your private notes and key holder phone NEVER show to outsiders!',
    whenToUse: [
      'When an owner gives you a new flat for Sale or Rent.',
      'To record Floor/Wing, Security Deposit & Lease Expiry (on rentals), or Google Maps link.',
      'To copy a clean public brochure link (`/p/...`) to send to a buyer or co-broker.'
    ],
    iconLegend: [
      {
        symbol: '➕ + Add Property',
        name: 'Green Button (Top Right)',
        colorNote: 'Solid Emerald Green',
        whatItMeans: 'Adds a new residential or commercial property.',
        whatHappensWhenClicked: 'Opens the Add Property form with Sale/Rent fields, Floor, Maps link & Private Key Notes.'
      },
      {
        symbol: '🔗 Share',
        name: 'Share Button on Card/Row',
        colorNote: 'Blue/Slate Pill',
        whatItMeans: 'Shares this property’s public page link.',
        whatHappensWhenClicked: 'Opens the Share popup to send via WhatsApp, Email, or Share with Anyone.'
      },
      {
        symbol: '📄 Copy Link',
        name: 'Copy Public Link Icon',
        colorNote: 'Outline Button',
        whatItMeans: 'Copies the safe client link (/p/...) to your clipboard.',
        whatHappensWhenClicked: 'Copies the link instantly—paste anywhere in WhatsApp or SMS.'
      },
      {
        symbol: '🌐 Open Link',
        name: 'External Link Arrow',
        colorNote: 'Small Square Arrow Icon',
        whatItMeans: 'Lets you preview what the buyer will see.',
        whatHappensWhenClicked: 'Opens the public property page (/p/...) in a new browser tab.'
      },
      {
        symbol: '🔒 Orange Box (Inside Form)',
        name: 'Private Key Holder & Notes',
        colorNote: 'Soft Orange Dashed Box',
        whatItMeans: 'Only your agency team can read this.',
        whatHappensWhenClicked: 'Type watchman phone, owner instructions, or flat number—hidden from all client links.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Click "+ Add Property" and Pick Sale or Rent',
        action: 'Click green "+ Add Property". Choose "For Sale" or "For Rent". If you choose "For Rent", purple Security Deposit and Lease Expiry boxes appear automatically!',
        exactFieldOrButton: '+ Add Property -> Purpose Selector (For Sale / For Rent)',
        sampleInput: 'Title: 3 BHK Sea View, Lodha Park • Carpet Area: 1650 sq.ft. • Floor: 14th Floor Wing A',
        result: 'Organizes Sale and Rental properties with exact Indian measurements.',
        proTip: 'Paste the Google Maps link so buyers and junior agents reach the gate without calling for directions.',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Enter Floor, RERA Carpet Area & Private Key Holder Phone',
        action: 'Scroll down inside the form to fill Floor/Wing, Google Maps Link, and inside the orange dashed box add the Watchman/Key-Holder Phone and Owner Notes.',
        exactFieldOrButton: 'Floor/Maps Fields & Orange 🔒 Private Broker Notes Box',
        sampleInput: 'Key Holder: Ramesh Watchman - +91 98200 11122',
        result: 'Keeps keys & owner details inside your office while showing clean specs to buyers.',
        proTip: 'Never type owner phone inside the Public Description box—always put it in the Orange Private box.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Filter Inventory by Purpose, Status, or Card/List View',
        action: 'Use All / For Sale / For Rent tabs, search by society or locality, or switch between Photo Cards and Compact Table View.',
        exactFieldOrButton: 'Filter Tabs & View Switcher',
        sampleInput: 'Click "For Rent" + "Available" to see vacant rental flats',
        result: 'Shows instant counts for Available, Under Offer, Sold Out, and Leased units.',
        proTip: 'Deals moving to Token Paid or Closed Won automatically update property status for you.',
        hotspotIndex: 3
      },
      {
        number: 4,
        title: 'Send or Preview Public Client Link (/p/...)',
        action: 'Click "Share" on any flat to send on WhatsApp, or click the external arrow icon to preview the exact public brochure page.',
        exactFieldOrButton: 'Share & Public Link Buttons on Each Flat',
        sampleInput: 'Click Share -> Enter buyer mobile -> Click Send on WhatsApp',
        result: 'Client gets a branded page with photos, Carpet Area, and Google Maps link.',
        proTip: 'Use "Restricted" privacy mode in Edit Property to show "Price on Request" for ultra-luxury owners.',
        hotspotIndex: 4
      }
    ],
    keyControls: [
      {
        name: 'Privacy Modes (Public / Restricted / Private)',
        type: 'toggle',
        description: 'Public shows price & details; Restricted shows "Price on Request"; Private hides public links completely.',
        bestPractice: 'Use "Restricted" for HNW villas and "Private" for off-market pockets.'
      },
      {
        name: 'Rental Security Deposit & Lease Expiry',
        type: 'button',
        description: 'Appears automatically when Purpose is "For Rent" so you never forget renewal commissions.',
        bestPractice: 'Record the 11-month lease expiry date on every closed rental.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Add / Edit Property Form (With Floor, Maps, Rental & Key Box)',
        triggerButton: '+ Add Property (Top Right Green Button) or Edit Pencil',
        purpose: 'Save flat details, rental deposit/expiry, Google Maps link, photos, and private key-holder info.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/properties-create.png',
        stepByStep: [
          'Pick Purpose ("For Sale" or "For Rent"), Asset Type, BHK, and Status.',
          'Fill City, Locality, Asking Price (₹), and RERA Carpet Area.',
          'Add Floor/Wing, Google Maps Link (and Deposit/Lease Expiry if For Rent).',
          'Put Watchman/Owner phone strictly inside the Orange Private box and click Save.'
        ],
        keyFields: [
          { fieldName: 'Property Title & Price *', inputType: 'Text & Rupee Number', guidance: 'Example: 4 BHK Lodha Park • ₹85000000 (shows ₹8.5 Cr)' },
          { fieldName: 'Floor & Google Maps Link', inputType: 'Text & URL', guidance: 'Appears neatly on the client brochure page' },
          { fieldName: 'Security Deposit & Lease Expiry', inputType: 'For Rent Only', guidance: 'Shown automatically when For Rent is selected' },
          { fieldName: '🔒 Private Key Holder & Notes', inputType: 'Orange Vault Box', guidance: 'Strictly private—never appears on public /p/ pages' }
        ],
        operatorTip: 'Upload at least 3 clear photos (Exterior, Living Hall, Balcony) so buyers reply faster!'
      }
    ],
    whatsAppVault: [
      {
        title: 'Pitching a Single Property with Safe Link',
        useCase: 'Sharing one specific flat after talking to an owner',
        hinglishScript: 'Namaste {BuyerName} ji, {Locality} mein ek verified {BHK} available hai:\n💰 Price: {Price}\n📐 Carpet Area: {CarpetArea} Sq.Ft.\n📍 Photos aur Google Maps location yahan dekhein: {PublicLink}',
        englishScript: 'Hello {BuyerName}, here is a verified {BHK} in {Locality}:\n💰 Price: {Price}\n📐 Carpet Area: {CarpetArea} Sq.Ft.\n📍 View full photos & Google Maps location here: {PublicLink}'
      }
    ],
    closingTactics: {
      proTip: 'Always fill RERA Carpet Area (not just super built-up) so serious buyers trust your listing immediately.',
      legalTrapToAvoid: 'Always ask owners if keys are with watchman or tenant before driving a client to the gate.',
      statOrMetric: 'Listings with 3+ photos and a Google Maps link get 2.7x more site visit requests.'
    },
    mockPreview: {
      windowTitle: 'Properties Screen (/dashboard/properties)',
      subtitle: 'Private Owner Vault • Public /p/ Showcase • Rental & Floor Specs',
      stats: [
        { label: 'Active Inventory', value: '12 Units', color: '#0f766e' },
        { label: 'Privacy Shield', value: 'Owner Hidden', color: '#059669' }
      ],
      hotspots: [
        { id: 1, x: 89, y: 14, title: '+ Add Property', description: 'Open the full form including Floor, Maps, Rental Deposit, and Private Key Box.', actionHint: 'Click to list a new Sale or Rent unit' },
        { id: 2, x: 35, y: 27, title: 'For Sale / For Rent Switch', description: 'Filter inventory between Resale/Builder and Rental units.', actionHint: 'Click a tab to filter' },
        { id: 3, x: 45, y: 66, title: 'Property Photo Cards', description: 'Shows photo carousel, ₹ price, BHK, Carpet Area, and status.', actionHint: 'Click card or Edit to update specs' },
        { id: 4, x: 75, y: 80, title: 'Safe Share & Copy Link', description: 'Share /p/... link safely with zero owner contact leaked.', actionHint: 'Click Share or Copy Link' }
      ]
    }
  },

  // ── 4. SITE VISITS ──────────────────────────────────────────────────────────
  {
    id: 'site-visits',
    name: 'Site Visits (Today, Upcoming & Past Tours)',
    shortName: 'Site Visits',
    category: 'core',
    icon: MapPinIcon,
    url: '/dashboard/site-visits',
    screenshotUrl: '/images/tutorials/site-visits.png',
    badge: 'KEY DAILY WORKFLOW',
    badgeColor: '#059669',
    reraComplianceTag: 'Clean 3-Tab Schedule: Today, Upcoming, Past',
    primaryGoal: 'Never double-book a showing, track Today / Upcoming / Past visits clearly, and convert hot tours into Deals in 1 click.',
    frequency: 'Check every morning and right after finishing each showing',
    targetRole: 'Field Agents & Showing Coordinators',
    closingImpact: 'Converting a happy visit straight into a Deal with 1 click cuts follow-up drop-off.',
    tagline: 'Simple Today / Upcoming / Past schedule tabs, Calendar View, WhatsApp invites & 1-click Convert to Deal.',
    overview:
      'Site Visits tracks every appointment where you take a buyer or tenant to inspect a flat. Row 2 has ONLY three super-clear schedule pills: **Today** (visits happening today), **Upcoming** (future dates after today), and **Past** (completed or earlier dates). Inside each visit card you can update status, send a WhatsApp schedule/reminder, or click **"Convert to Deal"** right away!',
    whenToUse: [
      'Every morning on the "Today" tab to confirm today’s inspection times and key passes.',
      'In the "Upcoming" tab to prepare tomorrow’s and weekend’s gate passes.',
      'Right after a client likes a flat—click "Convert to Deal" on that visit card.'
    ],
    iconLegend: [
      {
        symbol: '🟢 Today / Upcoming / Past',
        name: '3 Schedule Pills (Row 2)',
        colorNote: 'Emerald Active Pill',
        whatItMeans: 'Separates Today’s tours, future tours (Upcoming), and older tours (Past) with zero overlap.',
        whatHappensWhenClicked: 'Instantly filters the timeline and Calendar View to show only that time group.'
      },
      {
        symbol: '💼 Convert to Deal',
        name: 'Blue Deal Button on Visit Card',
        colorNote: 'Soft Blue Outline Box',
        whatItMeans: 'Turns a successful site visit into an active transaction in Deals.',
        whatHappensWhenClicked: 'Opens "Deals" with the Create Deal popup ALREADY pre-filled with the Client Name, Phone, Property, and Buy/Rent type!'
      },
      {
        symbol: '🟢 Share / WhatsApp',
        name: 'Green WhatsApp Button',
        colorNote: 'Solid WhatsApp Green',
        whatItMeans: 'Shares tour time and flat details with the client or anyone else.',
        whatHappensWhenClicked: 'Opens the Share popup so you can send the visit invite on WhatsApp or Email.'
      },
      {
        symbol: '📆 List / Calendar View',
        name: 'Top View Switcher',
        colorNote: 'Toggle Next to + Book Visit',
        whatItMeans: 'Lets you view tours as a timeline list OR a full month calendar grid.',
        whatHappensWhenClicked: 'Switches between scrolling cards and the 7-day month grid (with + buttons on any date).'
      },
      {
        symbol: '🟢 Status Dropdown',
        name: 'Visit Status Pill (Right Side of Card)',
        colorNote: 'Colored Status Pill',
        whatItMeans: 'Scheduled, Confirmed, Completed, Rescheduled, Cancelled, or No Show.',
        whatHappensWhenClicked: 'Lets you mark "Completed" or "Cancelled" in 1 tap.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Switch Between Today, Upcoming, and Past Visits',
        action: 'Look at the "Schedule:" row. Click "Today" for today’s tours, "Upcoming" for future dates, or "Past" for previous visits. You can also filter by Status (Scheduled, Confirmed, Completed, Cancelled) in the row below.',
        exactFieldOrButton: 'Schedule Pills: Today | Upcoming | Past',
        sampleInput: 'Click "Today" in the morning -> Click "Upcoming" for weekend planning',
        result: 'Shows exact counts for Today, Upcoming, and Past with zero confusion.',
        proTip: 'If Today shows 0 visits and you have older/future ones, click the quick "View Upcoming" or "View Past" buttons in the empty box.',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Book a Single Flat Tour or Multi-Stop Tour',
        action: 'Click green "+ Book Visit" at the top right. Pick the Client, select 1 or multiple flats (great for Saturday showing routes!), pick the Date, and choose a 1-hour Time Slot.',
        exactFieldOrButton: '+ Book Visit Button (Top Right)',
        sampleInput: 'Client: Vikram Malhotra • Date: Tomorrow • Time: 11:00 AM - 12:00 PM',
        result: 'Automatically switches to the matching tab (Today, Upcoming, or Past) so you see your saved visit immediately!',
        proTip: 'Use "Multi-Property Selector" when showing 3 flats in the same neighborhood on one trip.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Send Visit Reminder on WhatsApp',
        action: 'Click the green "Share / WhatsApp" button at the bottom right of any visit card.',
        exactFieldOrButton: 'Share / WhatsApp Button on Visit Card',
        sampleInput: 'Send visit confirmation 2 hours before appointment',
        result: 'Opens Share & Distribute popup with pre-written date, time, and tour stops.',
        proTip: 'Use "Share with Anyone" inside that popup if you need to forward the schedule to a society watchman or co-broker.',
        hotspotIndex: 3
      },
      {
        number: 4,
        title: 'Click "Convert to Deal" When the Buyer Makes an Offer',
        action: 'Once a visit goes well, click the blue "Convert to Deal" button next to Share / WhatsApp.',
        exactFieldOrButton: 'Blue "Convert to Deal" Button on Visit Card',
        sampleInput: 'Click Convert to Deal -> Confirm ₹ Deal Value -> Click Save Deal',
        result: 'Jumps directly to Deals with Client Name, Phone, Property, and Buy/Rent already filled in!',
        proTip: 'Mark the visit "Completed" right before converting to a Deal so your history stays clean.',
        hotspotIndex: 4
      }
    ],
    keyControls: [
      {
        name: 'Today / Upcoming / Past Partition',
        type: 'filter',
        description: 'Clean date-based schedule tabs without mixing today’s tours with future dates.',
        bestPractice: 'Use "Today" during field hours and "Upcoming" at 6 PM to plan tomorrow.'
      },
      {
        name: '1-Click Convert to Deal',
        type: 'button',
        description: 'Transfers client, phone, flat, and purpose straight into a new Deal form.',
        bestPractice: 'Trigger right after a verbal token/offer discussion at the flat.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Book / Edit Site Visit Drawer',
        triggerButton: '+ Book Visit (Top Right) or Edit Button on Card',
        purpose: 'Schedule a single-flat showing or multi-stop tour, assign time slot, priority, and notes.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/site-visits-create.png',
        stepByStep: [
          'Click "+ Book Visit" (or "+" inside any date square in Calendar View).',
          'Choose Client and pick 1 or more Properties.',
          'Set Date and Time Slot, plus Buy/Rent and Priority.',
          'Click "Book Visit" — the list automatically lands on Today, Upcoming, or Past!'
        ],
        keyFields: [
          { fieldName: 'Client Name & Phone', inputType: 'Searchable Dropdown', guidance: 'Auto-fills phone from existing Inquiries' },
          { fieldName: 'Property / Multi-Stop Tour', inputType: 'Multi-Property Picker', guidance: 'Pick 1 flat or Stop 1, Stop 2, Stop 3' },
          { fieldName: 'Date & Time Slot', inputType: 'Date + Slot Dropdown', guidance: 'Clear 1-hour blocks so agents never clash' }
        ],
        operatorTip: 'Put gate pass instructions or "Meet at Gate 1 Lobby" inside Notes so the client reads them cleanly.'
      }
    ],
    whatsAppVault: [
      {
        title: 'Site Visit Confirmation (Evening Before)',
        useCase: 'Confirming tomorrow’s tour so the client doesn’t cancel',
        hinglishScript: 'Namaste {BuyerName} ji! Kal {Date} ko {TimeSlot} par {PropertyName} ka site visit confirm hai. Main gate par milunga—location pin abhi bhej raha hoon.',
        englishScript: 'Hello {BuyerName}! Confirming our site visit tomorrow ({Date}) at {TimeSlot} for {PropertyName}. I will meet you at the main visitor gate.'
      }
    ],
    closingTactics: {
      proTip: 'Arrive 15 minutes early to switch on lights, open balcony curtains, and clear lobby entry with security.',
      legalTrapToAvoid: 'Never let a buyer inspect an occupied flat without the owner or tenant confirming beforehand.',
      statOrMetric: 'Sending a reminder 2 hours before visit cuts client No-Shows by 88%.'
    },
    mockPreview: {
      windowTitle: 'Site Visits Screen (/dashboard/site-visits)',
      subtitle: 'Today / Upcoming / Past • Calendar View • Convert to Deal',
      stats: [
        { label: 'Schedule Tabs', value: 'Today • Upcoming • Past', color: '#059669' },
        { label: 'Next Step', value: 'Convert to Deal', color: '#2563eb' }
      ],
      hotspots: [
        { id: 1, x: 25, y: 31, title: 'Today / Upcoming / Past Pills', description: 'Clean 3-tab schedule filter—no overlapping or missing visits.', actionHint: 'Click Today, Upcoming, or Past' },
        { id: 2, x: 92, y: 15, title: '+ Book Visit & Calendar View', description: 'Switch between List & Calendar View or click + Book Visit.', actionHint: 'Click + Book Visit to schedule' },
        { id: 3, x: 90, y: 66, title: 'Share / WhatsApp', description: 'Send tour itinerary to the buyer or anyone on WhatsApp.', actionHint: 'Click Share / WhatsApp button' },
        { id: 4, x: 80, y: 66, title: 'Convert to Deal Button', description: 'Turns a hot site visit into a tracked Deal in 1 click.', actionHint: 'Click Convert to Deal after a great tour' }
      ]
    }
  },

  // ── 5. DEALS ────────────────────────────────────────────────────────────────
  {
    id: 'deals',
    name: 'Deals (Offer to Token, Registry & Commission)',
    shortName: 'Deals',
    category: 'core',
    icon: BriefcaseIcon,
    url: '/dashboard/deals',
    screenshotUrl: '/images/tutorials/deals.png',
    badge: 'CLOSING & COMMISSION',
    badgeColor: '#d97706',
    reraComplianceTag: 'Tracks Co-Broker Splits & Auto-Locks Properties',
    primaryGoal: 'Move every accepted offer cleanly through Token, Agreement, Registration, and generate a GST brokerage bill in 1 click.',
    frequency: 'Update whenever an offer, token, agreement, or co-broker split changes',
    targetRole: 'Deal Closers, Senior Brokers & Agency Owners',
    closingImpact: 'Auto-locking sold flats prevents double-pitching, and 1-click invoicing ensures you collect fees on time.',
    tagline: 'Visual Kanban deal board with Expected Close Date, Co-Broker Split, Auto-Sold Lock & 1-Click Invoice.',
    overview:
      'Once a buyer says "Let’s finalize!", track it here in Deals. You can drag cards between columns (or use the pill dropdown on mobile/list view). Every deal stores the Deal Value (₹), Commission Rate (like 2% or 1 Month Rent), Expected Close Date, and Co-Broker Split %. Best of all: moving a deal to **Token Paid** or **Closed Won** automatically updates the linked property status, and clicking **Invoice** opens a pre-filled GST bill!',
    whenToUse: [
      'When a buyer makes a verbal offer or pays Token/Bayana advance.',
      'To track whether another co-broker is splitting 50/50 commission.',
      'To generate the brokerage GST invoice immediately when a deal closes.'
    ],
    iconLegend: [
      {
        symbol: '🧾 Invoice',
        name: 'Green Invoice Button on Card',
        colorNote: 'Soft Green Pill',
        whatItMeans: 'Creates a GST Brokerage Invoice straight from this deal.',
        whatHappensWhenClicked: 'Opens Invoices with the form ALREADY pre-filled with Client Name, Phone, Deal Title, SAC 997221, and calculated ₹ commission!'
      },
      {
        symbol: '📊 Board / List View',
        name: 'View Toggle (Top Right)',
        colorNote: 'Segmented Pill Control',
        whatItMeans: 'Board shows vertical columns by stage; List shows easy scrolling cards.',
        whatHappensWhenClicked: 'Switches instantly between Kanban columns and cards.'
      },
      {
        symbol: '🏷️ Stage Pill Dropdown',
        name: 'Stage Switcher on Card',
        colorNote: 'Colored Stage Pill',
        whatItMeans: 'Changes deal stage (Offer, Token Paid, Agreement, Closed Won, Lost).',
        whatHappensWhenClicked: 'Updates deal stage AND automatically sets the linked property to "Under Offer" (on Token Paid) or "Sold Out / Leased / Rented" (on Closed Won).'
      },
      {
        symbol: '🕒 History',
        name: 'Audit History Button',
        colorNote: 'Gray Button',
        whatItMeans: 'Shows when the deal was created and every stage move.',
        whatHappensWhenClicked: 'Opens the right-side timeline drawer.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Click "+ Create Deal" (or Come from Site Visits)',
        action: 'Click "+ Create Deal" at the top right (or click "Convert to Deal" from a Site Visit). Pick Stage, Client, Property, Deal Type, and Deal Value (₹).',
        exactFieldOrButton: '+ Create Deal -> Transaction Form',
        sampleInput: 'Client: Vikram Malhotra • Property: Lodha Park • Value: ₹8,50,00,000 • Commission: 2%',
        result: 'Calculates brokerage value and adds the card to the matching pipeline stage column.',
        proTip: 'Always enter Expected Close Date so you can plan your monthly cashflow.',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Fill Commission Rate & Co-Broker Split (If Shared)',
        action: 'Inside the Deal form, enter Brokerage Rate (e.g. "2%" or "1 Month Rent"). If closing jointly with another agent, enter Co-Broker Name and Split % (e.g. "50").',
        exactFieldOrButton: 'Commission Rate, Expected Close & Co-Broker Split Fields',
        sampleInput: 'Co-Broker: Sharma Estates • Split: 50%',
        result: 'Keeps clear transparency on what part of the brokerage belongs to your partner.',
        proTip: 'Always sign the Co-Broker 50:50 MoU from Help & Support -> Legal Forms before key handover.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Move Stage & Auto-Lock the Property',
        action: 'Drag the card to the next column OR click the Stage pill on the card and choose "Token Paid" or "Closed Won".',
        exactFieldOrButton: 'Stage Pill Dropdown or Drag-and-Drop Card',
        sampleInput: 'Switch Stage -> "Token Paid" or "Closed Won"',
        result: 'Automatically marks the linked flat "Under Offer" or "Sold Out / Leased" so teammates stop pitching it!',
        proTip: 'Works seamlessly on mobile using the Stage pill dropdown without needing drag-and-drop.',
        hotspotIndex: 3
      },
      {
        number: 4,
        title: 'Click "Invoice" to Bill Your Brokerage Fee',
        action: 'On any Deal card, click the green "Invoice" button.',
        exactFieldOrButton: 'Green "Invoice" Button on Deal Card',
        sampleInput: 'Click Invoice on Vikram Malhotra deal -> Verify ₹17,00,000 + GST -> Save',
        result: 'Opens Invoices with Client, Phone, Deal Reference, SAC 997221, and 2% Fee pre-loaded!',
        proTip: 'Double-check GST toggle in Settings -> Invoice Settings if you bill with 18% GST.',
        hotspotIndex: 4
      }
    ],
    keyControls: [
      {
        name: '1-Click Deal to Invoice',
        type: 'button',
        description: 'Passes Client, Phone, Deal Title, and computed Commission ₹ straight to New Invoice.',
        bestPractice: 'Raise the invoice right when Token/Agreement signs so clients clear it smoothly.'
      },
      {
        name: 'Auto-Property Status Sync',
        type: 'toggle',
        description: 'Moving a deal to Token Paid or Closed Won updates the linked property status automatically.',
        bestPractice: 'Select the exact linked property from the dropdown so auto-sync matches cleanly.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Create / Edit Deal Drawer (Commission, Close Date & Co-Broker)',
        triggerButton: '+ Create Deal (Top Right) or Click Any Deal Card',
        purpose: 'Capture deal value, brokerage %, expected close date, and optional co-broker split.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/deals-create.png',
        stepByStep: [
          'Pick Pipeline Stage at the top (e.g., Negotiation, Token Received).',
          'Pick Client and Property (or come directly from Site Visits).',
          'Enter Deal Value (₹), Commission Rate (e.g. 2%), and Expected Close Date.',
          'Optionally enter Co-Broker Name & Split % and click "Save Deal".'
        ],
        keyFields: [
          { fieldName: 'Deal Value (₹) *', inputType: 'Rupee Number', guidance: 'Full transaction price (example: 85000000 for ₹8.5 Cr)' },
          { fieldName: 'Brokerage / Commission Rate', inputType: 'Text', guidance: 'Example: "2%" or "1 Month Rent"' },
          { fieldName: 'Expected Close Date', inputType: 'Date Picker', guidance: 'Target registration/signing date' },
          { fieldName: 'Co-Broker & Split %', inputType: 'Text & % Number', guidance: 'Track 50/50 partner splits clearly' }
        ],
        operatorTip: 'Click any saved card anytime to adjust deal value after buyer-seller negotiation!'
      }
    ],
    whatsAppVault: [
      {
        title: 'Token / Bayana Milestone Confirmation',
        useCase: 'Right after buyer and seller agree on price',
        hinglishScript: 'Badhai ho {BuyerName} ji! ₹{Price} par deal lock ho gayi hai. Token payment & Agreement checklist bhej raha hoon—aap please confirmation check kar lein.',
        englishScript: 'Congratulations {BuyerName}! The deal is finalized at ₹{Price}. Sending over the token & agreement next steps so we can lock the registration date.'
      }
    ],
    closingTactics: {
      proTip: 'Collect 50% of brokerage at Agreement to Sell (ATS) and 50% at Registration—never leave 100% until post-possession.',
      legalTrapToAvoid: 'Ensure 1% TDS (Form 26QB) is discussed on properties above ₹50 Lakhs so registry isn’t delayed.',
      statOrMetric: 'Agencies tracking expected close dates collect invoices 2x faster.'
    },
    mockPreview: {
      windowTitle: 'Deals Board (/dashboard/deals)',
      subtitle: 'Kanban Pipeline • Commission & Co-Broker Splits • 1-Click Invoice',
      stats: [
        { label: 'Pipeline Board', value: 'Drag or Tap Pill', color: '#d97706' },
        { label: 'Billing Shortcut', value: '1-Click Invoice', color: '#059669' }
      ],
      hotspots: [
        { id: 1, x: 91, y: 14, title: '+ Create Deal', description: 'Open the Deal drawer with Commission %, Close Date & Co-Broker Split.', actionHint: 'Click to add a new deal' },
        { id: 2, x: 24, y: 27, title: 'Buy / Rent & Stage Filters', description: 'Filter deals by Sale vs Lease or inspect one stage.', actionHint: 'Switch Board / List view at top right' },
        { id: 3, x: 20, y: 63, title: 'Stage Pill & Property Lock', description: 'Move deal stages—Token Paid/Closed Won updates property status automatically!', actionHint: 'Click the stage badge on any card' },
        { id: 4, x: 16, y: 63, title: 'Green Invoice Button', description: 'Jump straight into Invoices pre-filled with buyer & brokerage fee.', actionHint: 'Click Invoice on any deal card' }
      ]
    }
  },

  // ── 6. DOCUMENTS ────────────────────────────────────────────────────────────
  {
    id: 'documents',
    name: 'Documents (Safe File Folder for PDFs & Photos)',
    shortName: 'Documents',
    category: 'operations',
    icon: FileTextIcon,
    url: '/dashboard/documents',
    screenshotUrl: '/images/tutorials/documents.png',
    badge: 'SECURE VAULT & VIEWER',
    badgeColor: '#0284c7',
    reraComplianceTag: 'DPDP Safe: Private Until Explicitly Shared',
    primaryGoal: 'Keep RERA certificates, Society NOCs, KYC PDFs, and floor plans organized, preview them inside the app, and share safely.',
    frequency: 'Use whenever uploading KYC, agreements, or sending documents to clients',
    targetRole: 'All Agents & Back-Office Coordinators',
    closingImpact: 'Having verified Society NOCs and RERA certificates ready cuts closing delays in half.',
    tagline: 'Upload PDFs or images (up to 5 MB), preview cleanly inside the app, and share via safe client links.',
    overview:
      '"Documents" is your safe digital filing cabinet. Store Draft Agreements, RERA Certificates, Society NOCs, and Client PAN/Aadhaar scans. Clicking **Preview** opens the file cleanly right inside AgentLadders (with zoom/rotate for images and PDF viewer). From the Preview bar you can click **History**, **Share** (opens cleanly in front with Client or Anyone options!), or **Download**.',
    whenToUse: [
      'When saving signed Token receipts, Draft Agreements, Society NOCs, or KYC PDFs.',
      'To double-check a PDF or floor plan image before sending it to a buyer.',
      'To send a clean tracked document link (`/d/...`) on WhatsApp or Email.'
    ],
    iconLegend: [
      {
        symbol: '➕ + Upload Document',
        name: 'Green Upload Button (Top Right)',
        colorNote: 'Solid Emerald Green',
        whatItMeans: 'Uploads a PDF, PNG, JPG, Word, or Excel file (up to 5 MB).',
        whatHappensWhenClicked: 'Opens the Upload Document box so you can browse a file, pick Category (Contracts, KYC, Compliance), and link it to a Client/Property.'
      },
      {
        symbol: '👁️ Preview',
        name: 'Preview Button on Card/Row',
        colorNote: 'Dark Slate / Outline Pill',
        whatItMeans: 'Opens the document right on your screen without leaving the CRM.',
        whatHappensWhenClicked: 'Opens the full Preview popup with History, Share (which opens on top!), and Download buttons.'
      },
      {
        symbol: '🔗 Share',
        name: 'Blue Share Button (Inside Card & Preview)',
        colorNote: 'Blue Pill',
        whatItMeans: 'Creates a public link for this file and sends via WhatsApp/Email.',
        whatHappensWhenClicked: 'Opens the "Share & Distribute" window cleanly in front of Preview—choose "Share Directly with Client" or "Share with Anyone".'
      },
      {
        symbol: '⬇️ Download',
        name: 'Dark Download Button',
        colorNote: 'Dark Navy Button',
        whatItMeans: 'Saves a copy of the PDF/image to your phone or computer.',
        whatHappensWhenClicked: 'Downloads the file directly with its original filename.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Upload a File with "+ Upload Document"',
        action: 'Click green "+ Upload Document". Pick your PDF, Image, or Document (up to 5 MB), select Category (e.g., Contracts & MOUs, KYC Documents, Compliance), and link it to a Buyer or Flat.',
        exactFieldOrButton: '+ Upload Document -> Browse File -> Save to Vault',
        sampleInput: 'File: Lodha_NOC.pdf • Category: Title Deeds • Linked to: Vikram Malhotra',
        result: 'Saves securely in your agency vault—kept private by default until you share it.',
        proTip: 'Always pick the right Category pill so you can filter KYC vs Contracts in 1 click.',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Filter by Category or Switch Grid / List View',
        action: 'Click Category tabs (All, Contracts & MOUs, Compliance, Title Deeds, KYC Documents) or switch between Cards and Table rows.',
        exactFieldOrButton: 'Category Filter Pills & Search Box',
        sampleInput: 'Click "Compliance" to find RERA certificates fast',
        result: 'Filters documents instantly across hundreds of files.',
        proTip: 'Use the Search box to type just part of a client’s name or filename.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Preview Any File Right Inside AgentLadders',
        action: 'Click "Preview" on any row or card. PDFs load inside the viewer and images get Zoom (+ / -) and Rotate buttons!',
        exactFieldOrButton: 'Preview Button -> In-App Viewer',
        sampleInput: 'Click Preview on Dummy_PDF.pdf',
        result: 'Shows the document clearly with History, Share, and Download buttons along the bottom bar.',
        proTip: 'No WhatsApp clutter in the viewer—use the blue Share button to share via WhatsApp, Email, or Link!',
        hotspotIndex: 3
      },
      {
        number: 4,
        title: 'Share Directly From Inside Preview (Opens in Front!)',
        action: 'While viewing a document, click the blue "Share" button at the bottom. The "Share & Distribute" window pops right in front.',
        exactFieldOrButton: 'Blue "Share" Button in Preview Bottom Bar',
        sampleInput: 'Click Share -> Choose Client or "Share with Anyone" -> Click Send on WhatsApp or Copy Link',
        result: 'Generates a clean public `/d/...` download link and opens WhatsApp/Email immediately.',
        proTip: 'Private KYC files are never public until you explicitly share them.',
        hotspotIndex: 4
      }
    ],
    keyControls: [
      {
        name: 'Private by Default + Explicit Share Token',
        type: 'toggle',
        description: 'Files are private to your agency unless you click Share to generate a `/d/...` client link.',
        bestPractice: 'Never share Client PAN/Aadhaar KYC externally without owner/buyer consent.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Document Preview Viewer (Clean PDF & Image Popup)',
        triggerButton: 'Preview Button on Any Document',
        purpose: 'Inspect PDFs and images safely without downloading first, then History, Share, or Download.',
        actionType: 'edit',
        screenshotUrl: '/images/tutorials/modals/documents-preview.png',
        stepByStep: [
          'Click "Preview" on any file row or card.',
          'Read the PDF directly inside the viewer (or Zoom/Rotate images).',
          'Click "History", "Share", or "Download" at the bottom bar.'
        ],
        keyFields: [
          { fieldName: 'History Button', inputType: 'Bottom Bar Action', guidance: 'Shows who uploaded and shared this file' },
          { fieldName: 'Share Button', inputType: 'Bottom Bar Action', guidance: 'Opens Share & Distribute right on top of the preview!' }
        ],
        operatorTip: 'You can press the Esc key anytime to close the viewer fast.'
      },
      {
        modalTitle: 'Share & Distribute Modal (Client OR Anyone)',
        triggerButton: 'Blue Share Icon (Inside Preview or on Card)',
        purpose: 'Send tracked document links to any CRM client or type any new mobile/email under "Share with Anyone".',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/documents-share.png',
        stepByStep: [
          'Click "Share" on any document card or inside Preview.',
          'Pick "Share Directly with Client" (select from CRM) OR "Share with Anyone" (type any number/email).',
          'Optionally edit the message at the bottom and click Send on WhatsApp, Send Email, or Copy Link.'
        ],
        keyFields: [
          { fieldName: 'Copy Link Button', inputType: '1-Click Copy', guidance: 'Copies `/d/...` public document link' },
          { fieldName: 'Share with Anyone Tab', inputType: '2-Tab Switch', guidance: 'Works even if the lawyer/banker is not saved in your CRM!' }
        ],
        operatorTip: 'Click "Edit Text ▼" before sending on WhatsApp if you want to add a custom note to a lawyer or bank manager.'
      },
      {
        modalTitle: 'Upload New Document Modal',
        triggerButton: '+ Upload Document (Top Right)',
        purpose: 'Store new PDFs, images, agreements, or NOCs (max 5 MB) in your agency folder.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/documents-create.png',
        stepByStep: [
          'Click green "+ Upload Document".',
          'Click the drop zone to choose a file from your computer/phone.',
          'Select Category, optionally link a Client/Flat, and click Upload.'
        ],
        keyFields: [
          { fieldName: 'File Picker', inputType: 'PDF/PNG/JPG/DOCX (Max 5 MB)', guidance: 'Drag & drop or click to browse' },
          { fieldName: 'Category', inputType: 'Dropdown', guidance: 'Contracts & MOUs, Compliance, Title Deeds, KYC Documents' }
        ],
        operatorTip: 'Name files clearly before uploading (e.g., "Lodha_Park_RERA_Cert.pdf") so anyone in your office recognizes them.'
      }
    ],
    whatsAppVault: [
      {
        title: 'Sending Draft Agreement / NOC to Client',
        useCase: 'Sharing a verified document link from Documents',
        hinglishScript: 'Namaste {ClientName} ji! {PropertyName} se judi {DocName} file bhej raha hoon. Aap neeche link par click karke dekh aur download kar sakte hain:\n{DocLink}',
        englishScript: 'Hello {ClientName}, sharing {DocName} for {PropertyName}. You can view or download a copy directly from this link:\n{DocLink}'
      }
    ],
    closingTactics: {
      proTip: 'Create one clean folder habit: upload Floor Plan + Society NOC + RERA Cert for every active flat right away.',
      legalTrapToAvoid: 'Always watermark or label draft Agreements "DRAFT - FOR REVIEW ONLY" until stamp duty & final terms are locked.',
      statOrMetric: 'Ready digital document vaults prevent 60% of last-minute home loan delays.'
    },
    mockPreview: {
      windowTitle: 'Documents Screen (/dashboard/documents)',
      subtitle: 'Secure Upload • Built-In Viewer • Client & Anyone Sharing',
      stats: [
        { label: 'Max File Size', value: '5 MB Safe Upload', color: '#0284c7' },
        { label: 'Share Modes', value: 'Client or Anyone', color: '#059669' }
      ],
      hotspots: [
        { id: 1, x: 91, y: 15, title: '+ Upload Document', description: 'Upload PDF, Images, Word, or Excel files cleanly into the vault.', actionHint: 'Click to upload a file' },
        { id: 2, x: 35, y: 27, title: 'Category Tabs', description: 'Filter between Contracts, Compliance, Title Deeds, and KYC.', actionHint: 'Click a tab to filter files' },
        { id: 3, x: 82, y: 54, title: 'Preview & Share Buttons', description: 'Inspect files inside the app and click Share cleanly on top.', actionHint: 'Click Preview or Share icon' },
        { id: 4, x: 86, y: 54, title: 'Download Copy', description: 'Download the original PDF or image anytime.', actionHint: 'Click Download icon' }
      ]
    }
  },

  // ── 7. INVOICES ─────────────────────────────────────────────────────────────
  {
    id: 'invoices',
    name: 'Invoices (Brokerage Bills & GST)',
    shortName: 'Invoices',
    category: 'operations',
    icon: ReceiptIcon,
    url: '/dashboard/invoices',
    screenshotUrl: '/images/tutorials/invoices.png',
    badge: '18% GST & SAC 997221 READY',
    badgeColor: '#059669',
    reraComplianceTag: 'Supports CGST+SGST, IGST & Print PDF',
    primaryGoal: 'Create professional Indian brokerage bills (with or without GST), share them, and track Paid vs Pending.',
    frequency: 'Every time a deal reaches Token, Agreement, or Registration',
    targetRole: 'Agency Owners & Accounts Staff',
    closingImpact: 'Sending a proper GST-ready invoice makes buyers and builders pay brokerage much faster.',
    tagline: '1-click prefill from Deals, brokerage fee calculator, GST split, and printable PDF.',
    overview:
      '"Invoices" lets you generate crisp Indian real estate commission bills in seconds. Even better: if you click **Invoice** on a card in the Deals page, this screen opens with Client Name, Mobile, Deal Reference, SAC `997221`, and ₹ Fee ALREADY filled in! You can print/save as PDF, mark Paid with NEFT/UPI details, or send a polite payment reminder via WhatsApp.',
    whenToUse: [
      'When a deal closes (or click "Invoice" directly inside the Deals screen).',
      'To compute 1% or 2% of property value quickly using the built-in Brokerage Calculator.',
      'To record NEFT / RTGS / UPI payment reference once money hits your bank.'
    ],
    iconLegend: [
      {
        symbol: '➕ + Generate Invoice',
        name: 'Green Create Bill Button',
        colorNote: 'Solid Emerald Green',
        whatItMeans: 'Opens the invoice builder popup.',
        whatHappensWhenClicked: 'Lets you pick a client, calculate 1%–2% fee, toggle GST (None / CGST+SGST / IGST), and save.'
      },
      {
        symbol: '🖨️ Print / PDF Icon',
        name: 'Printer Preview Button',
        colorNote: 'Slate Icon',
        whatItMeans: 'Shows the clean A4 tax invoice layout.',
        whatHappensWhenClicked: 'Opens print preview with your Agency Logo, GSTIN, Bank RTGS details, and Amount in Indian Words!'
      },
      {
        symbol: '🟢 WhatsApp Icon',
        name: 'Payment Reminder Share',
        colorNote: 'Green Chat Icon',
        whatItMeans: 'Sends invoice amount & due date on WhatsApp.',
        whatHappensWhenClicked: 'Opens Share modal with pre-written polite reminder message.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Click "Generate Invoice" (Or Come Straight from Deals)',
        action: 'Click "+ Generate Invoice" at the top right (or click the green "Invoice" button on any Deal card to auto-fill!).',
        exactFieldOrButton: '+ Generate Invoice (Top Right)',
        sampleInput: 'Client: Vikram Malhotra • SAC: 997221 • Amount: ₹17,00,000',
        result: 'Creates a numbered bill (like INV-2026-4810) with Indian number-to-words ready.',
        proTip: 'Configure your Agency GSTIN, PAN, and Bank IFSC once in Settings -> Invoice Settings so every bill has them automatically!',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Choose Tax Type (No Tax, Intra-State CGST+SGST, or IGST)',
        action: 'At the bottom of the invoice popup, pick GST rate (18% standard brokerage GST or None if not GST-registered).',
        exactFieldOrButton: 'GST Tax Type & Rate Selectors',
        sampleInput: 'Intra-State (9% CGST + 9% SGST) on ₹10,00,000 -> Total ₹11,80,000',
        result: 'Automatically calculates CGST, SGST, IGST, and total in Words.',
        proTip: 'Make sure "Enable GST Taxation" is turned ON inside Settings -> Invoice Settings.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Print PDF or Share Payment Request on WhatsApp',
        action: 'Use the Print icon on any invoice row to Save as PDF, or click Share/WhatsApp to nudge pending payments.',
        exactFieldOrButton: 'Row Action Icons (Print / Share / Edit)',
        sampleInput: 'Print PDF -> Save to phone -> Send with Share modal',
        result: 'Gives the buyer/builder an executive-grade bill with QR/NEFT instructions.',
        proTip: 'When money arrives in your bank, edit Status to "Paid" and save the UTR/UPI number for your CA.',
        hotspotIndex: 3
      }
    ],
    keyControls: [
      {
        name: 'Built-In Brokerage % Calculator',
        type: 'button',
        description: 'Enter Deal Price and tap 1% / 2% to auto-fill line item fee.',
        bestPractice: 'Always put the Flat/Project name in the Deal Ref field for clean accounting.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Generate / Edit Brokerage Invoice Modal',
        triggerButton: '+ Generate Invoice (or Invoice button on Deals)',
        purpose: 'Build GST or non-GST brokerage invoices with SAC 997221 and bank instructions.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/invoices-create.png',
        stepByStep: [
          'Pick Client Name & Mobile.',
          'Check or enter Line Item Description, SAC (997221), and Amount.',
          'Choose GST option (None or 18% CGST+SGST / IGST) and Due Date.',
          'Click "Save Invoice".'
        ],
        keyFields: [
          { fieldName: 'SAC Code', inputType: 'Dropdown', guidance: '997221 is standard for Real Estate Brokerage' },
          { fieldName: 'Payment Details (When Paid)', inputType: 'NEFT / UPI + Ref No.', guidance: 'Saves transaction ID cleanly for tax filing' }
        ],
        operatorTip: 'Adding Bank Name, Account Number & IFSC inside Settings -> Invoice Settings puts them on every single invoice automatically.'
      }
    ],
    whatsAppVault: [
      {
        title: 'Polite Brokerage Invoice Reminder',
        useCase: 'Sharing invoice details on WhatsApp',
        hinglishScript: 'Namaste {ClientName} ji, {PropertyName} deal ke liye Invoice #{InvoiceNumber} (Total: ₹{Amount}) bhej raha hoon. Due date {DueDate} hai—bank details invoice par attached hain. Thank you!',
        englishScript: 'Hello {ClientName}, sharing Invoice #{InvoiceNumber} for {PropertyName} (Total: ₹{Amount}, due {DueDate}). Bank NEFT/UPI details are printed at the bottom. Thank you!'
      }
    ],
    closingTactics: {
      proTip: 'Confirm ahead of time whether the buyer is deducting 5% TDS under Section 194H so net bank transfer matches.',
      legalTrapToAvoid: 'Never charge GST on an invoice unless your firm holds an active GSTIN.',
      statOrMetric: 'Digital invoices with clear due dates get settled 3x faster than verbal reminders.'
    },
    mockPreview: {
      windowTitle: 'Invoices Screen (/dashboard/invoices)',
      subtitle: '18% GST Ready • SAC 997221 • Deal Prefill • Printable PDF',
      stats: [
        { label: 'Tax Standard', value: '9% CGST + 9% SGST', color: '#059669' },
        { label: 'Deals Link', value: 'Auto-Prefilled', color: '#2563eb' }
      ],
      hotspots: [
        { id: 1, x: 89, y: 14, title: '+ Generate Invoice', description: 'Open the full brokerage billing form.', actionHint: 'Click to create a new bill' },
        { id: 2, x: 35, y: 27, title: 'Paid / Pending / Overdue Filter', description: 'See who has paid and who needs a reminder.', actionHint: 'Click Pending or Overdue' },
        { id: 3, x: 86, y: 54, title: 'Print PDF & WhatsApp Reminder', description: 'Print A4 tax invoice PDF or send payment note on WhatsApp.', actionHint: 'Click Printer or Share icon' }
      ]
    }
  },

  // ── 8. TASKS ────────────────────────────────────────────────────────────────
  {
    id: 'tasks',
    name: 'Tasks (Daily Follow-Ups & Checklists)',
    shortName: 'Tasks',
    category: 'operations',
    icon: CheckSquareIcon,
    url: '/dashboard/tasks',
    screenshotUrl: '/images/tutorials/tasks.png',
    badge: 'ZERO MISSED FOLLOW-UPS',
    badgeColor: '#7c3aed',
    reraComplianceTag: '1-Tap Mark Done & Call/WhatsApp',
    primaryGoal: 'Keep every callback, society gate pass, TDS challan, and registry checklist in one place.',
    frequency: 'Review every morning and add reminders right after buyer calls',
    targetRole: 'All Agents & Operations Staff',
    closingImpact: '80% of brokerage deals happen after the 4th follow-up—Tasks ensures you never drop the ball.',
    tagline: 'Quick due-date buttons (Today, Tomorrow, In 3 Days), priority colors, and 1-tap Mark Done.',
    overview:
      '"Tasks" is your personal to-do board built specifically for Indian property brokers. Group tasks into Pending, In Progress, Completed, and Overdue. Each task lets you tap **Today / Tomorrow / In 3 Days** for fast scheduling, enter a client’s 10-digit WhatsApp number for 1-tap follow-up, and mark Done in one click.',
    whenToUse: [
      'When a buyer says "Call me back this Saturday morning".',
      'To remind yourself to get Society NOC or collect Form 26QB TDS challan.',
      'To assign follow-ups to another teammate in your agency.'
    ],
    iconLegend: [
      {
        symbol: '➕ + New Task',
        name: 'Green Button (Top Right)',
        colorNote: 'Solid Emerald Green',
        whatItMeans: 'Adds a new reminder or checklist item.',
        whatHappensWhenClicked: 'Opens the Add Task popup with quick Today/Tomorrow/In 3 Days buttons.'
      },
      {
        symbol: '🔴 Overdue Tab / Badge',
        name: 'Red Alert Badge',
        colorNote: 'Soft Red Pill',
        whatItMeans: 'Due date has already passed and task is still not Completed.',
        whatHappensWhenClicked: 'Filters to show only missed items so you clear them first.'
      },
      {
        symbol: '🟢 WhatsApp / Phone Icon',
        name: '1-Tap Client Reach',
        colorNote: 'Green Chat / Call Icons',
        whatItMeans: 'Contact the client linked to this task directly.',
        whatHappensWhenClicked: 'Opens WhatsApp or Phone dialer without having to look up their number.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Click "+ New Task" and Tap Today / Tomorrow / Next Week',
        action: 'Click "+ New Task", write what needs doing (e.g., "Follow up with Rohit after Bandra visit"), pick Category, and tap Today or Tomorrow instead of typing dates manually!',
        exactFieldOrButton: '+ New Task -> Quick Date Buttons',
        sampleInput: 'Task: Follow up with Rohit • Tap: Tomorrow • Priority: High',
        result: 'Saves straight to your Pending queue and shows up on the Today Dashboard when due.',
        proTip: 'Always fill Client Phone inside the task so you can WhatsApp right from the card tomorrow morning!',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Check Due Today & Overdue Pills',
        action: 'Look across the filter pills: All Tasks, Due Today, Urgent, Overdue, Completed.',
        exactFieldOrButton: 'Filter Tabs at Top of Tasks',
        sampleInput: 'Click "Overdue" every morning at 9:30 AM',
        result: 'Shows everything waiting on you so zero deadlines slip.',
        proTip: 'You can also complete tasks directly from the Today Home screen!',
        hotspotIndex: 2
      }
    ],
    keyControls: [
      {
        name: '1-Click Due Date Shortcuts',
        type: 'button',
        description: 'Quick Today, Tomorrow, In 3 Days, and Next Week buttons inside Add Task.',
        bestPractice: 'Use "In 3 Days" right after sending a property shortlist on WhatsApp.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Schedule Action Item & Follow-up Modal',
        triggerButton: '+ New Task (Top Right)',
        purpose: 'Create a prioritized reminder with quick date shortcuts, assignee, and client phone.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/tasks-create.png',
        stepByStep: [
          'Type Task Title (e.g., "Collect Form 26QB TDS challan").',
          'Pick Category, Priority, and Status.',
          'Tap Today / Tomorrow / In 3 Days / Next Week.',
          'Optionally add Assigned Team Member + 10-digit Client Phone and click Save Task.'
        ],
        keyFields: [
          { fieldName: 'Quick Due Date Buttons', inputType: '4 Shortcut Pills', guidance: 'No calendar hunting required' },
          { fieldName: 'Client Phone (10 Digits)', inputType: '+91 Phone Input', guidance: 'Enables 1-tap WhatsApp & Call on the task card' }
        ],
        operatorTip: 'Set "Token & Escrow Agreement" category for payment follow-ups so they stand out visually.'
      }
    ],
    whatsAppVault: [
      {
        title: '3-Day Polite Follow-Up After Sending Flats',
        useCase: 'When a "Follow-up" task turns due',
        hinglishScript: 'Namaste {ClientName} ji! Jo flats maine parso share kiye the unmein se kaunsa option aapko sabse zyada pasand aaya? Agar kuch alag floor ya locality dekhni ho toh batayein.',
        englishScript: 'Hello {ClientName}! Just following up on the options I shared earlier—did any of those layouts stand out to you, or should I line up a couple of fresh options?'
      }
    ],
    closingTactics: {
      proTip: 'Never finish a client call without creating either a Site Visit OR a 3-day follow-up Task.',
      legalTrapToAvoid: 'Keep Registry & RERA verification tasks separate from general callbacks so legal deadlines never get buried.',
      statOrMetric: 'Consistent 3-day follow-ups double buyer response rates.'
    },
    mockPreview: {
      windowTitle: 'Tasks Screen (/dashboard/tasks)',
      subtitle: 'Quick Due Dates • Overdue Alerts • 1-Tap Client Reach',
      stats: [
        { label: 'Schedule Shortcuts', value: 'Today / Tomorrow / +3d', color: '#7c3aed' },
        { label: 'Syncs With', value: 'Today Work Queue', color: '#059669' }
      ],
      hotspots: [
        { id: 1, x: 91, y: 15, title: '+ New Task', description: 'Open the follow-up scheduler with Today/Tomorrow shortcut pills.', actionHint: 'Click to create a task' },
        { id: 2, x: 35, y: 40, title: 'Status & Overdue Pills', description: 'Filter Pending, Due Today, Urgent, or Overdue items fast.', actionHint: 'Click Overdue to clear missed items' }
      ]
    }
  },

  // ── 9. HELP & SUPPORT ───────────────────────────────────────────────────────
  {
    id: 'support',
    name: 'Help & Support (Guides, Legal Forms & Admin Tickets)',
    shortName: 'Help & Support',
    category: 'admin',
    icon: MessageCircleIcon,
    url: '/dashboard/support',
    screenshotUrl: '/images/tutorials/support.png',
    badge: 'READY LEGAL FORMS + HELP DESK',
    badgeColor: '#0284c7',
    reraComplianceTag: 'Leave & License, NCNDA, Co-Broker 50:50 Templates',
    primaryGoal: 'Read beginner FAQs, copy/print Indian legal templates (Rent, Mandate, 50:50 MoU), and talk directly to Support HQ.',
    frequency: 'Use whenever you need a ready agreement format or technical help',
    targetRole: 'All Agents & Agency Owners',
    closingImpact: 'Ready Leave & License and 50:50 Co-Broker contracts protect your commission before handing over keys.',
    tagline: 'Plain-English FAQs, 6 printable Indian brokerage contracts, Terms/Privacy, and live Support Tickets.',
    overview:
      '"Help & Support" has 4 super-useful tabs: **1. Beginner FAQs & Simple Guide** (plain-English answers to common questions), **2. Legal Agreement Forms** (copy or print 11-Month Leave & License, Commission Mandate, Co-Broker 50:50 MoU, Channel Partner Agreement, Off-Market NCNDA), **3. Terms & Privacy Policy**, and **4. Support Tickets** (write straight to our engineering & support team).',
    whenToUse: [
      'When closing an 11-month rental or 50:50 co-broker deal and you need a clean agreement draft.',
      'When you want to learn how a button, RERA rule, or invoice tax setting works.',
      'To raise a support ticket or ask for help on any account/technical question.'
    ],
    iconLegend: [
      {
        symbol: '➕ + New Support Ticket',
        name: 'Green Ticket Button (Top Right)',
        colorNote: 'Solid Emerald Green',
        whatItMeans: 'Sends a message directly to the AgentLadders Support team.',
        whatHappensWhenClicked: 'Opens a clean form to pick Category, Priority, write your question, and track replies.'
      },
      {
        symbol: '📜 Copy / Print Form',
        name: 'Action Buttons on Legal Contracts Tab',
        colorNote: 'Outline & Navy Buttons',
        whatItMeans: 'Copies clean agreement text or opens printable formatting.',
        whatHappensWhenClicked: 'Lets you paste straight into Word/Google Docs or print directly.'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Search Plain-English FAQs in Tab 1',
        action: 'Type any keyword (like "WhatsApp", "Today", "GST", "Duplicate") in the FAQ search box or click a category pill.',
        exactFieldOrButton: 'FAQs & Guides Tab + Search Bar',
        sampleInput: 'Search "duplicate" or "co-broker"',
        result: 'Shows step-by-step plain-English explanations immediately.',
        proTip: 'Check FAQs first—most setup questions take 10 seconds to answer there!',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Copy or Print Ready Real Estate Legal Drafts in Tab 2',
        action: 'Click "Legal Forms & Contracts". Pick 11-Month Leave & License, Broker Commission Mandate, or 50:50 Co-Broker MoU, then click Copy or Print.',
        exactFieldOrButton: 'Contracts Tab -> Copy / Print Buttons',
        sampleInput: 'Select "Co-Brokerage 50:50 Split MoU" -> Click Print',
        result: 'Ready-to-sign agreement text with placeholders clearly marked.',
        proTip: 'Still have your local advocate verify high-value Sale Agreements.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Submit a Support Ticket Anytime',
        action: 'Click green "+ New Support Ticket" at the top right, describe your issue, and watch live replies under "My Support Tickets".',
        exactFieldOrButton: '+ New Support Ticket (Top Right)',
        sampleInput: 'Subject: Need help setting GSTIN on invoices',
        result: 'Creates a tracked ticket handled directly by Support HQ.',
        proTip: 'Include the page name (e.g., Deals or Documents) so our team helps you faster.',
        hotspotIndex: 3
      }
    ],
    keyControls: [
      {
        name: '6 Ready Indian Brokerage Templates',
        type: 'export',
        description: 'Leave & License (11-Month), NRI Landlord Mandate, 1-2% Commission Mandate, Co-Broker 50:50 MoU, Builder CP, and Off-Market NCNDA.',
        bestPractice: 'Always execute a Co-Broker 50:50 MoU before visiting a partner listing.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Raise Support Ticket Modal',
        triggerButton: '+ New Support Ticket (Top Right)',
        purpose: 'Contact AgentLadders engineering/support with priority & category tagging.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/support-create.png',
        stepByStep: [
          'Click "+ New Support Ticket" at the top right.',
          'Pick Category (Technical, Billing, Legal/Compliance) & Priority.',
          'Describe your question clearly and click "Submit Ticket".'
        ],
        keyFields: [
          { fieldName: 'Subject & Category', inputType: 'Text & Dropdown', guidance: 'Helps route to the right specialist quickly' },
          { fieldName: 'Detailed Description', inputType: 'Text Area', guidance: 'Tell us which screen or button you clicked' }
        ],
        operatorTip: 'You can keep replying inside any existing ticket thread without creating duplicates.'
      }
    ],
    whatsAppVault: [
      {
        title: 'Sharing Contract Review Status with Partner Broker',
        useCase: 'Sending the 50:50 Co-Brokerage MoU terms to a partner',
        hinglishScript: 'Namaste {BrokerName} ji, 50:50 commission sharing MoU ready kar diya hai {PropertyName} deal ke liye. Main aapko copy bhej raha hoon taaki dono sides clear rahein.',
        englishScript: 'Hi {BrokerName}, I have prepared our standard 50:50 Co-Brokerage Split MoU for {PropertyName} so both teams have complete clarity before the client inspection.'
      }
    ],
    closingTactics: {
      proTip: 'Bookmark `/help` as well—it gives visitors and new staff a quick visual starting guide without needing to log in.',
      legalTrapToAvoid: 'Templates are practical starting drafts—never skip formal stamping/e-registration where state law requires it.',
      statOrMetric: 'Agencies using written Commission Mandates reduce brokerage disputes by 90%+.'
    },
    mockPreview: {
      windowTitle: 'Help & Support (/dashboard/support)',
      subtitle: 'FAQs • Legal Drafts • Terms & Privacy • Live Support Tickets',
      stats: [
        { label: 'Legal Templates', value: '6 Ready Drafts', color: '#0284c7' },
        { label: 'Support Response', value: 'Tracked Tickets', color: '#059669' }
      ],
      hotspots: [
        { id: 1, x: 25, y: 24, title: '4 Support Tabs', description: 'Switch between FAQs, Legal Contracts, Terms & Privacy, and Support Tickets.', actionHint: 'Click any tab' },
        { id: 2, x: 35, y: 46, title: 'Search FAQs / Templates', description: 'Search questions or contracts in plain English.', actionHint: 'Type any word like RERA or GST' },
        { id: 3, x: 90, y: 14, title: '+ New Support Ticket', description: 'Open a direct help ticket with Support HQ.', actionHint: 'Click green button at top right' }
      ]
    }
  },

  // ── 10. SETTINGS ────────────────────────────────────────────────────────────
  {
    id: 'settings',
    name: 'Settings (Office Setup, Logo, GST, Staff & 2FA)',
    shortName: 'Settings',
    category: 'admin',
    icon: SettingsIcon,
    url: '/dashboard/settings',
    screenshotUrl: '/images/tutorials/settings.png',
    badge: 'AGENCY CONTROL CENTER',
    badgeColor: '#475569',
    reraComplianceTag: '2FA Lock + GSTIN / RERA + Custom Dropdowns',
    primaryGoal: 'Set up your agency logo, colors, GST/bank invoice footer, invite team agents, and protect accounts with 2FA.',
    frequency: 'Set up on Day 1, and update whenever hiring staff or changing bank/GST details',
    targetRole: 'Agency Owners & Managers (Staff see Profile & Security)',
    closingImpact: 'Branded logos, clean RERA numbers, and bank RTGS details on every brochure and invoice look 10x more trustworthy.',
    tagline: '8 organized tabs for Branding, Colors, Tax/Bank Details, Team Invites, Security 2FA, and CRM Options.',
    overview:
      '"Settings" lets you tailor AgentLadders to look and work like your own office software. Upload your logo, pick your color theme, type your GSTIN & Bank IFSC once for all invoices, invite junior brokers with role permissions, turn on Google Authenticator 2FA, and add custom BHK/Property/Stage options.',
    whenToUse: [
      'Right after signing up: add Agency Name, Official WhatsApp Number, Logo, and RERA/GST details.',
      'When a new agent joins your team—invite them under "Users & Roles".',
      'To turn on 2-Factor Authentication (2FA) under "Profile & Security".'
    ],
    iconLegend: [
      {
        symbol: '💾 Save Changes',
        name: 'Green Save Button',
        colorNote: 'Solid Emerald Green',
        whatItMeans: 'Saves your settings cleanly to the server.',
        whatHappensWhenClicked: 'Updates your Agency branding, sidebar, invoices, and public links immediately.'
      },
      {
        symbol: '➕ + Invite Member',
        name: 'Add Staff Button (Users & Roles Tab)',
        colorNote: 'Green Button',
        whatItMeans: 'Creates an invitation link for a teammate.',
        whatHappensWhenClicked: 'Adds the teammate with their assigned Role (Manager or Team Agent).'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Fill Agency Profile & Upload Your Office Logo',
        action: 'In Tab 1 ("Agency Profile"), type your Agency Name, Official WhatsApp Phone, and upload your logo image.',
        exactFieldOrButton: 'Agency Profile Tab -> Upload Logo & Save',
        sampleInput: 'Agency: Vance Luxury Realty • WhatsApp: +91 98200 12345',
        result: 'Your brand name & logo appear on the sidebar, invoices, and public property pages.',
        proTip: 'Click "Theme & Typography" (Tab 2) to match your logo’s brand colors (Emerald, Sapphire, Rose Gold, etc.).',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Configure GST, RERA ID & Bank RTGS Details (Invoice Settings)',
        action: 'Open Tab 3 ("Invoice Settings"). Turn ON GST Taxation if GST-registered, enter PAN, GSTIN, State, and Bank IFSC/Account Number.',
        exactFieldOrButton: 'Invoice Settings Tab',
        sampleInput: 'GSTIN: 27ABCDE1234F1Z5 • SAC: 997221 • Bank: HDFC Bank',
        result: 'Every invoice automatically prints these compliance & bank transfer details!',
        proTip: 'Check "Authorized Signatory Name" so your name prints neatly at the bottom of bills.',
        hotspotIndex: 2
      },
      {
        number: 3,
        title: 'Invite Team Members & Turn On 2FA Security',
        action: 'Use Tab 4 ("Users & Roles") to add junior brokers, and Tab 7 ("Profile & Security") to set up Google Authenticator 2FA + review active device logins.',
        exactFieldOrButton: 'Users & Roles + Profile & Security Tabs',
        sampleInput: 'Invite agent email -> Copy invite link -> Enable 2FA QR',
        result: 'Every agent gets their own password, audit trail, and optional remote logout protection.',
        proTip: 'Always save your 5 emergency 2FA backup codes safely when turning on Authenticator!',
        hotspotIndex: 3
      },
      {
        number: 4,
        title: 'Customize Dropdown Options & Status Colors (Configuration)',
        action: 'Open Tab 8 ("Configuration") to add custom BHK sizes, Property Types, Lead Sources, or Deal Stages, and customize status badge colors.',
        exactFieldOrButton: 'Configuration Tab',
        sampleInput: 'Add "4.5 BHK Sky Villa" or custom lead source "Instagram Reels"',
        result: 'New options sync immediately across Inquiries, Properties, Visits, and Deals.',
        proTip: 'Keep status names short (1–2 words) so table pills look super crisp on mobile phones.',
        hotspotIndex: 4
      }
    ],
    keyControls: [
      {
        name: '8 Organized Settings Tabs',
        type: 'toggle',
        description: 'Agency Profile, Theme, Invoice Settings, Users, Billing, Notifications, Profile & Security, Configuration.',
        bestPractice: 'Complete Tabs 1 and 3 on Day 1 so all public links and bills carry your identity.'
      }
    ],
    modalShowcase: [
      {
        modalTitle: 'Theme, Typography & Color Customizer',
        triggerButton: 'Theme & Typography Tab',
        purpose: 'Switch font styles and accent palette across the entire dashboard.',
        actionType: 'edit',
        screenshotUrl: '/images/tutorials/modals/settings-theme.png',
        stepByStep: [
          'Click "Theme & Typography".',
          'Pick a color palette (Emerald, Royal Sapphire, Rose Gold, etc.) and font.',
          'Click Save Theme.'
        ],
        keyFields: [
          { fieldName: 'Color Scheme', inputType: 'Palette Cards', guidance: 'Updates buttons, badges, and active nav instantly' }
        ],
        operatorTip: 'Emerald Green + Roboto works best for clean daylight readability in outdoor sunlight.'
      },
      {
        modalTitle: 'Invoice Tax, RERA & Bank RTGS Settings',
        triggerButton: 'Invoice Settings Tab',
        purpose: 'Pre-configure PAN, GSTIN, SAC 997221, Bank IFSC, and Footer notes.',
        actionType: 'edit',
        screenshotUrl: '/images/tutorials/modals/settings-invoice.png',
        stepByStep: [
          'Click "Invoice Settings".',
          'Fill Company Legal Name, GSTIN/PAN, RERA No, and Bank Account details.',
          'Click Save Settings.'
        ],
        keyFields: [
          { fieldName: 'Enable GST Toggle', inputType: 'Switch', guidance: 'Turn off if you issue non-GST commission bills' }
        ],
        operatorTip: 'Set SAC 997221 once here so every invoice auto-selects the real estate brokerage code.'
      },
      {
        modalTitle: 'Users & Roles (Team Invitations)',
        triggerButton: 'Users & Roles Tab -> Invite Member',
        purpose: 'Invite co-agents and manage who has Owner vs Agent access.',
        actionType: 'create',
        screenshotUrl: '/images/tutorials/modals/settings-add-user.png',
        stepByStep: [
          'Click "Users & Roles".',
          'Click Invite User, enter Name, Email & Role.',
          'Send the generated invite link directly to your teammate.'
        ],
        keyFields: [
          { fieldName: 'Role', inputType: 'Owner / Manager / Team Agent', guidance: 'Team Agents cannot overwrite agency bank/GST settings' }
        ],
        operatorTip: 'Revoke access immediately from here whenever a staff member leaves the brokerage.'
      },
      {
        modalTitle: 'Profile, Password & 2FA Authenticator',
        triggerButton: 'Profile & Security Tab',
        purpose: 'Enable Google Authenticator 2FA, change password, and check active sessions.',
        actionType: 'edit',
        screenshotUrl: '/images/tutorials/modals/settings-2fa.png',
        stepByStep: [
          'Click "Profile & Security".',
          'Click Setup 2FA, scan the QR code in Google Authenticator, verify 6-digit code, and save your backup codes.'
        ],
        keyFields: [
          { fieldName: 'TOTP 2FA', inputType: 'QR + 6-Digit Code', guidance: 'Protects your buyer & owner database even if a password leaks' }
        ],
        operatorTip: 'Check "Active Sessions" periodically and revoke unknown browsers with 1 click.'
      }
    ],
    whatsAppVault: [
      {
        title: 'Welcoming a New Team Agent',
        useCase: 'Sending invite link after adding a teammate under Users & Roles',
        hinglishScript: 'Welcome to the team {AgentName}! Humara AgentLadders CRM invite link bhej raha hoon—is par click karke apna password set kar lo aur Today screen check karo.',
        englishScript: 'Welcome aboard {AgentName}! Here is your AgentLadders workspace invite link—click to set your password and check today’s assigned buyer queue.'
      }
    ],
    closingTactics: {
      proTip: 'Turn on 2FA for Owner accounts—your buyer & landlord phone list is your #1 business asset.',
      legalTrapToAvoid: 'Only agency Owners/Managers should edit Bank & GST settings.',
      statOrMetric: 'Agencies with uploaded logos & bank details get 40% higher client response trust.'
    },
    mockPreview: {
      windowTitle: 'Settings (/dashboard/settings)',
      subtitle: 'Branding • Theme • GST & Bank • Team Roles • 2FA • Dropdown Config',
      stats: [
        { label: 'Settings Tabs', value: '8 Organized Tabs', color: '#475569' },
        { label: 'Security', value: '2FA + Sessions', color: '#059669' }
      ],
      hotspots: [
        { id: 1, x: 32, y: 20, title: 'Settings Tab Strip', description: 'Switch between Agency Profile, Theme, Invoice, Users, Security, and Configuration.', actionHint: 'Click any tab at the top' },
        { id: 2, x: 35, y: 52, title: 'Profile & Branding Form', description: 'Edit Agency Name, Official WhatsApp, Logo, and RERA/GST details.', actionHint: 'Update fields and click Save' },
        { id: 3, x: 60, y: 20, title: 'Users & Security Tabs', description: 'Invite team members or enable 2FA Authenticator lock.', actionHint: 'Open Users & Roles or Profile & Security' },
        { id: 4, x: 80, y: 20, title: 'Configuration Tab', description: 'Add custom BHKs, Lead Sources, Deal Stages & status colors.', actionHint: 'Open Configuration tab' }
      ]
    }
  },

  // ── 11. PUBLIC CLIENT PROPERTY PAGE (/p/[id]) ───────────────────────────────
  {
    id: 'public-listing',
    name: 'Public Client Brochure Page (/p/ Link View)',
    shortName: 'Client Page (/p/)',
    category: 'core',
    icon: ShareIcon,
    url: '/dashboard/properties',
    screenshotUrl: '/images/tutorials/public-listing.png',
    badge: 'WHAT YOUR BUYER SEES',
    badgeColor: '#16a34a',
    reraComplianceTag: 'Zero Owner Phone Leakage • Leads Auto-Sync Back',
    primaryGoal: 'Understand what happens when a buyer taps the `/p/...` link you send on WhatsApp.',
    frequency: 'Preview once so you pitch with complete confidence',
    targetRole: 'Every Broker Pitching Clients on WhatsApp',
    closingImpact: 'Buyers can swipe photos, open Google Maps, click "Interested", or self-book a Site Visit right into your CRM.',
    tagline: 'Clean mobile-first showcase page for buyers—zero owner contacts, built-in Inquiry & Visit booking.',
    overview:
      'Curious what your buyer sees when you click "Share" on a flat? This is it! Instead of sending 15 messy WhatsApp photos, your buyer gets one clean mini-website (`/p/...`) branded with YOUR Agency Name. They see the price (unless Restricted), Configuration, Carpet Area, Floor/Wing, Security Deposit (for rent), an **Open Location in Google Maps** button, and bottom buttons to **WhatsApp you**, mark **Interested**, or **Book Visit** straight into your dashboard!',
    whenToUse: [
      'When pitching any property to a buyer, tenant, or spouse on WhatsApp.',
      'When checking how your listing photos and description look on a buyer’s phone.'
    ],
    iconLegend: [
      {
        symbol: '❤️ Interested',
        name: 'Pink Pill & Bottom Button',
        colorNote: 'Soft Rose Pink',
        whatItMeans: 'Buyer lets you know they like this flat.',
        whatHappensWhenClicked: 'Opens a short Name/Phone popup—when submitted, a new Inquiry ("Self-Created") drops right into your CRM!'
      },
      {
        symbol: '📅 Schedule Site Visit',
        name: 'Green Visit Button',
        colorNote: 'Emerald Green',
        whatItMeans: 'Buyer picks their preferred tour date & time slot.',
        whatHappensWhenClicked: 'Creates BOTH an Inquiry and a Scheduled Site Visit automatically inside your dashboard!'
      },
      {
        symbol: '📍 Open Google Maps',
        name: 'Blue Location Button',
        colorNote: 'Soft Blue Box',
        whatItMeans: 'Appears whenever you pasted a Google Maps URL on the property.',
        whatHappensWhenClicked: 'Opens Google Maps directly so buyers see the neighborhood & connectivity.'
      },
      {
        symbol: '🟢 Connect with me on WhatsApp',
        name: 'Green Sticky Bottom Bar',
        colorNote: 'Full-Width Mobile Green Button',
        whatItMeans: 'Opens chat straight to YOUR agency WhatsApp number.',
        whatHappensWhenClicked: 'Starts a WhatsApp chat with you—never the property owner!'
      }
    ],
    steps: [
      {
        number: 1,
        title: 'Swipe High-Res Photos & Check Safe Specs',
        action: 'Buyers swipe left/right through tagged room photos (Exterior, Living Area, Balcony) and read Configuration, Carpet Area, Floor/Wing, and Purpose.',
        exactFieldOrButton: 'Full-Width Photo Carousel & Metrics Grid',
        sampleInput: '4 BHK • 2450 Sq.Ft Carpet Area • For Sale • ₹8.5 Cr',
        result: 'Zero clutter, zero owner phone numbers, and zero private broker notes!',
        proTip: 'Even if a client forwards this link to friends, every enquiry still routes straight to YOUR agency.',
        hotspotIndex: 1
      },
      {
        number: 2,
        title: 'Buyer Clicks "Interested" or "Book Visit" -> Auto-Syncs to CRM!',
        action: 'When the buyer taps "Interested" or "Book Visit" and enters their name & phone, AgentLadders automatically saves them into your Inquiries & Site Visits.',
        exactFieldOrButton: 'Sticky Bottom Bar (WhatsApp / Share / Interested / Book Visit)',
        sampleInput: 'Buyer submits date -> Appears instantly under Site Visits!',
        result: 'You capture hot buyers even while asleep or driving.',
        proTip: 'Always fill your Official WhatsApp phone in Settings -> Agency Profile so "Connect with me on WhatsApp" dials you!',
        hotspotIndex: 2
      }
    ],
    keyControls: [
      {
        name: 'Owner & Key-Holder Firewall',
        type: 'toggle',
        description: 'Owner name, owner phone, watchman phone, and private notes are stripped server-side before this page even loads.',
        bestPractice: 'Pitch freely on Instagram, LinkedIn, or WhatsApp Broadcasts—your source stays protected.'
      }
    ],
    modalShowcase: [],
    whatsAppVault: [
      {
        title: 'Clean Brochure Link Forward',
        useCase: 'Sending a /p/ link to any buyer',
        hinglishScript: 'Namaste {BuyerName} ji! {PropertyName} ki saari photos, floor detail, carpet area aur Google Maps pin is link par dekhein:\n{PublicLink}\nPasand aaye toh "Book Visit" par click kar sakte hain!',
        englishScript: 'Hello {BuyerName}! View photos, floor specs, carpet area, and location details for {PropertyName} here:\n{PublicLink}\nYou can tap "Book Visit" right on the page to pick your preferred time!'
      }
    ],
    closingTactics: {
      proTip: 'Open `/p/` once yourself after adding a flat to verify photos look sharp and Price/Restricted mode is set as desired.',
      legalTrapToAvoid: 'Never paste raw owner phone numbers inside the "Public Description" text box.',
      statOrMetric: 'Buyers using clean visual `/p/` links book visits 2.4x faster than plain text forwards.'
    },
    mockPreview: {
      windowTitle: 'Public Buyer Showcase (/p/[token])',
      subtitle: 'Tagged Photo Gallery • Safe Metrics • Self-Book Visit • Zero Owner Leaks',
      stats: [
        { label: 'Privacy Guarantee', value: 'Owner Phone Hidden', color: '#16a34a' },
        { label: 'Self-Service', value: 'Interested & Book Visit', color: '#2563eb' }
      ],
      hotspots: [
        { id: 1, x: 50, y: 28, title: 'Tagged Photo Carousel', description: 'Buyers swipe photos smoothly on phone or laptop.', actionHint: 'Add 3+ photos with room tags' },
        { id: 2, x: 84, y: 95, title: 'Interested & Book Visit Bar', description: 'Every inquiry or visit booked here flows right into your dashboard!', actionHint: 'Buyers self-book directly from WhatsApp' }
      ]
    }
  }
];
