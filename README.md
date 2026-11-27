# FeedForward
### Turning Surplus Food into Social Impact.

**FeedForward** is a technology-driven food rescue and redistribution platform designed to bridge the gap between restaurants with surplus food and NGOs serving communities in need.

The platform aims to reduce food waste through intelligent matching, real-time coordination, location-based discovery, and streamlined food rescue logistics—ensuring surplus food reaches the right people at the right time.

---

## 🌍 About the Project

Food waste and food insecurity coexist as major global challenges. Restaurants, food businesses, and other establishments often have surplus food that remains unused, while NGOs and community organizations require food resources to support people in need.

FeedForward provides a digital ecosystem that connects these stakeholders and facilitates the efficient redistribution of surplus food.

Through a centralized platform, restaurants can list surplus food, NGOs can discover and claim suitable donations, and delivery partners can coordinate transportation and monitor deliveries.

Our goal is to make food rescue **efficient, accessible, transparent, and scalable.**

---

## ✨ Key Features

### 🍽️ Restaurant Dashboard
- Register and manage restaurant profiles.
- Create and publish surplus food donations.
- Specify food quantity, category, preparation time, and expiry.
- Track donation status.
- Monitor claimed donations and deliveries.
- Receive notifications regarding donation claims and delivery progress.

### 🏢 NGO Dashboard
- Manage NGO profiles and organizational preferences.
- Set food requirements, dietary preferences, capacity, and location.
- Discover available food donations.
- View food donations on an interactive map.
- Evaluate food suitability, freshness, distance, and estimated delivery time.
- Accept or reject suitable donations.
- Track active rescues and deliveries.
- Maintain rescue history and impact statistics.

### 🤖 Smart Matching
FeedForward aims to intelligently match available food donations with NGOs based on:

- Geographic proximity
- Food preferences
- Dietary requirements
- Donation quantity
- NGO capacity
- Food freshness
- Pickup urgency
- Estimated transportation time

Recommendations are designed to prioritize donations that NGOs can realistically and safely rescue.

### 🗺️ Pune Rescue Grid
An interactive location-based food rescue interface designed to visualize available donations and facilitate efficient pickup.

Features include:

- Location-based donation discovery
- NGO and restaurant location visualization
- Food availability filtering
- Map-based donation selection
- Distance and estimated travel information
- Freshness and urgency indicators

### 🚚 Delivery Partner Ecosystem
A dedicated delivery management system connecting NGOs, restaurants, and delivery partners.

Planned capabilities include:

- Delivery request management
- Accept or reject delivery assignments
- Pickup and drop-off coordination
- Route visualization
- Estimated arrival times
- Delivery status updates
- Real-time location tracking
- Delivery notifications
- Delivery history

### 📊 Rescue History & Impact
Track the impact of food redistribution through meaningful metrics.

- Successfully rescued food
- Completed deliveries
- Food quantity redistributed
- Estimated meals served
- Food waste prevented
- Environmental impact estimates
- Expired and missed rescue opportunities

Impact statistics are intended to be calculated from actual platform activity.

---

## 🔄 How FeedForward Works

```mermaid
flowchart TD
    A[Restaurant Registers] --> B[Lists Surplus Food]
    B --> C[Donation Appears on Platform]
    C --> D[Smart Matching]
    D --> E[NGO Discovers Donation]
    E --> F[NGO Accepts Donation]
    F --> G[Delivery Coordination]
    G --> H[Delivery Partner Assigned]
    H --> I[Restaurant Pickup]
    I --> J[Food Transport]
    J --> K[NGO Receives Food]
    K --> L[Rescue Completed]
    L --> M[Impact Statistics Updated]
```

---

## 🏗️ System Architecture

FeedForward follows a multi-user architecture connecting three primary stakeholders:

```mermaid
flowchart LR
    R[Restaurant] --> FF[FeedForward Platform]
    N[NGO] --> FF
    D[Delivery Partner] --> FF

    FF --> DB[(Database)]
    FF --> MAP[Location & Mapping Services]
    FF --> RT[Realtime Updates]
    FF --> AI[Smart Matching Engine]

    DB --> R
    DB --> N
    DB --> D
```

---

## 🛠️ Tech Stack

> Update this section to match the exact technologies and versions used in the current implementation.

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| JavaScript | Application logic |
| Supabase | Backend, database, authentication and realtime functionality |
| PostgreSQL | Relational database |
| HTML5 & CSS3 | Structure and styling |
| Git & GitHub | Version control |
| GSAP | UI animation |
| ScrollTrigger | Scroll-based animations |
| Lenis | Smooth scrolling |
| Mapping APIs | Location visualization and route assistance |
| Weather APIs | Weather-aware delivery planning |

---

## 👥 User Roles

### Restaurant
Provides surplus food donations and coordinates with NGOs and delivery partners.

### NGO
Discovers suitable food donations, accepts rescue opportunities, coordinates pickups, and tracks impact.

### Delivery Partner
Accepts transportation requests, collects food from restaurants, and delivers it to NGOs.

---

## 📌 Project Objectives

- Reduce avoidable food waste.
- Improve accessibility to surplus food resources.
- Connect food donors with organizations serving communities in need.
- Optimize food rescue through location-based coordination.
- Improve delivery efficiency.
- Increase transparency in food redistribution.
- Track measurable social and environmental impact.
- Build a scalable digital ecosystem for food rescue.

---

## 🚀 Getting Started

### Prerequisites

Ensure you have installed:

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
```

### 2. Navigate to the Project Directory

```bash
cd Food-Waste-Prediction-and-Redistribution-Optimization-System
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

Add the required environment variables for your backend and external services.

Example:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Add other API keys only if the corresponding services are integrated.

**Never commit secrets, service-role keys, passwords, or private API credentials to GitHub.**

### 5. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal to access the application.

---

## 🗄️ Database

FeedForward uses a relational database to manage users, organizations, restaurants, donations, claims, deliveries, and platform activity.

The database is designed around relationships between:

- Users
- Organizations
- Restaurants
- Food Donations
- Donation Claims
- Delivery Assignments
- Delivery Status History
- Notifications
- Rescue Records
- Reviews
- Organization Preferences

Database migrations are maintained within the project's migration directory.

---

## 🔐 Security & Data Integrity

The platform is designed with data integrity and access control in mind.

- Authentication-based user access
- Organization-specific data
- Role-based permissions
- Database relationships and foreign keys
- UUID-based record identifiers
- Row Level Security (RLS)
- Protected organizational records
- Controlled delivery assignment
- Secure handling of environment variables

---

## 🎨 Design Philosophy

FeedForward follows a **Cinematic Luxury Food Rescue** design direction.

The interface emphasizes:

- Minimal and premium typography
- Warm neutral tones
- Deep forest green
- Editorial layouts
- High-quality food imagery
- Thoughtful whitespace
- Subtle interactions
- Smooth transitions
- Refined motion design
- Intuitive user experience

The design aims to balance functionality with a distinctive visual identity.

---

## 🌱 Impact

FeedForward aims to transform surplus food into meaningful social impact.

By connecting food donors, NGOs, and delivery partners through a coordinated platform, the system can help:

- Rescue surplus food before it goes to waste.
- Improve food accessibility.
- Reduce avoidable waste.
- Support community organizations.
- Improve donation coordination.
- Encourage sustainable food practices.

Impact metrics are intended to be derived from completed and verified rescue activities.

---

## 🔮 Future Scope

Potential future enhancements include:

- Advanced demand forecasting
- Predictive food rescue analytics
- AI-assisted donation prioritization
- Automated NGO–restaurant matching
- Live delivery tracking
- Route optimization
- Weather-aware delivery planning
- Food waste analytics
- Automated notifications
- Multi-city expansion
- Mobile application
- Advanced sustainability reporting
- Community engagement and feedback systems

---

## 🤝 Contributing

Contributions, suggestions, and feedback are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Commit your changes.
5. Submit a pull request.

---

## 📄 License

A license has not yet been specified.

Add an appropriate license before allowing external reuse or distribution.

---

## 💡 Vision

> **A world where surplus food becomes an opportunity to nourish communities instead of a source of waste.**

**FeedForward — Food rescued. Communities nourished. Futures sustained.**