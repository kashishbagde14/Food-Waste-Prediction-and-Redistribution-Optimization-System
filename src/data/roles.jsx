import React from 'react';
import { Utensils, HeartHandshake, Bike, ShieldCheck } from 'lucide-react';

export const ROLES = [
  {
    id: 'restaurant',
    title: 'Restaurant',
    subtitle: 'Food Donor',
    badge: 'Commercial Kitchen',
    description: 'Turn surplus dining, banquet, and bakery inventory into verified community meals.',
    icon: <Utensils size={26} />,
    color: '#174C3C',
    themeClass: 'role-restaurant',
    highlights: ['Automated expiry countdown', 'ESG tax write-off certificates', 'Free scheduled pickup'],
  },
  {
    id: 'ngo',
    title: 'NGO',
    subtitle: 'Relief Partner',
    badge: 'Charity & Shelter',
    description: 'Claim verified, nutritious surplus donations daily for family shelters and soup kitchens.',
    icon: <HeartHandshake size={26} />,
    color: '#2F7B64',
    themeClass: 'role-ngo',
    highlights: ['Live neighborhood surplus feed', 'Dietary tag filtering', 'Direct delivery to pantry'],
  },
  {
    id: 'delivery',
    title: 'Delivery Partner',
    subtitle: 'Eco Courier',
    badge: 'Green Fleet',
    description: 'Bridge the gap between donors and community tables using EV scooters or vans.',
    icon: <Bike size={26} />,
    color: '#A8C5A0',
    themeClass: 'role-delivery',
    highlights: ['Smart multi-stop routing', 'Carbon offset incentives', 'Thermal handling gear'],
  },
  {
    id: 'admin',
    title: 'Admin',
    subtitle: 'Operations',
    badge: 'Platform Governance',
    description: 'Govern system logistics, monitor health inspections, and coordinate municipal audits.',
    icon: <ShieldCheck size={26} />,
    color: '#D4A325',
    themeClass: 'role-admin',
    highlights: ['Citywide demand heatmaps', 'Donor & NGO verification', 'ESG impact exports'],
  },
];
