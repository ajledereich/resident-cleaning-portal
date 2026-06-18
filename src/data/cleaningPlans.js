export const PLANS = [
  {
    id: 'weekly',
    title: 'Weekly cleaning plan',
    description:
      'Ideal for busy professionals and families who want their home consistently maintained.',
    badge: { label: 'Best value', variant: 'gold' },
    featured: true,
    icon: 'calendar-week',
    image: '/images/weekly.jpg',
    imageAlt: 'Professional cleaner cleaning a window',
    frequency: '4× / month',
    includes: [
      'Kitchen cleaning',
      'Bathroom cleaning',
      'Dusting of all accessible surfaces',
      'Vacuuming and mopping',
      'Trash removal',
      'Bed making and light tidying',
    ],
    features: { deepBuildup: false, priorityScheduling: true, flexibleDate: false },
    buttonLabel: 'Select weekly plan',
  },
  {
    id: 'biweekly',
    title: 'Bi-weekly cleaning plan',
    description:
      'Our most popular option, providing a consistently clean home with less frequent visits.',
    badge: { label: 'Most popular', variant: 'info' },
    featured: true,
    icon: 'calendar-event',
    image: '/images/biweekly.jpg',
    imageAlt: 'Cleaner dusting surfaces in a bright living space',
    frequency: '2× / month',
    includes: [
      'Kitchen cleaning',
      'Bathroom cleaning',
      'Dusting of all accessible surfaces',
      'Vacuuming and mopping',
      'Trash removal',
      'Bed making and light tidying',
    ],
    features: { deepBuildup: false, priorityScheduling: true, flexibleDate: false },
    buttonLabel: 'Select bi-weekly plan',
  },
  {
    id: 'monthly',
    title: 'Monthly cleaning plan',
    description:
      'Perfect for residents who need a regular refresh and maintenance cleaning.',
    badge: null,
    featured: false,
    icon: 'calendar',
    image: '/images/monthly.jpg',
    imageAlt: 'Cleaner vacuuming a bright modern bedroom',
    frequency: '1× / month',
    includes: [
      'Kitchen cleaning',
      'Bathroom cleaning',
      'Dusting of all accessible surfaces',
      'Vacuuming and mopping',
      'Trash removal',
      'Bed making and light tidying',
      'Additional attention to buildup in kitchens & bathrooms',
    ],
    features: { deepBuildup: true, priorityScheduling: false, flexibleDate: false },
    buttonLabel: 'Select monthly plan',
  },
  {
    id: 'onetime',
    title: 'One-time cleaning service',
    description:
      'Book a cleaning whenever you need it without a recurring commitment.',
    badge: null,
    featured: false,
    image: '/images/onetime.jpg',
    imageAlt: 'Clean modern kitchen with open shelving',
    icon: 'home-check',
    frequency: 'As needed',
    includesLabel: 'Suitable for',
    includes: [
      'General housekeeping',
      'Pre-event cleaning',
      'Post-event cleaning',
      'Move-in cleaning',
      'Move-out cleaning',
      'Seasonal refreshes',
    ],
    features: { deepBuildup: false, priorityScheduling: false, flexibleDate: true },
    buttonLabel: 'Book one-time cleaning',
  },
];

export const TIME_WINDOWS = [
  '8 AM – 10 AM',
  '10 AM – 12 PM',
  '12 PM – 2 PM',
  '2 PM – 4 PM',
  '4 PM – 6 PM',
];

export const BEDROOM_OPTIONS = ['Studio', '1 bedroom', '2 bedrooms', '3 bedrooms', '4+ bedrooms'];
export const BATHROOM_OPTIONS = ['1 bathroom', '2 bathrooms', '3 bathrooms', '4+ bathrooms'];
