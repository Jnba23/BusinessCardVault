# Product Requirements Document (PRD)

## Core Problem
Standard contact lists lose context about who someone is, what their business feels like, and why you met them.

## MVP User Flows
1. **Card Ingestion:** User pastes raw text (email signature, LinkedIn bio, event notes) or uploads a photo of a physical card. The backend extracts structured contact data, classifies the business vibe into a visual theme, generates a vector embedding, and stores the card.
2. **Adaptive Gallery:** User browses saved cards in a responsive grid where each card dynamically renders in a tailored visual template matching the contact's profession/industry.
3. **Semantic + Keyword Search:** User searches naturally (e.g., *"fintech founder in Casablanca"* or *"3D motion designer"*) and gets ranked cards via hybrid `pgvector` cosine similarity + metadata filtering.
4. **Card Interaction:** Clicking a card opens a detail drawer or flips the card to reveal notes, clickable links, and a one-click `.vcf` (vCard) download.

## Out of Scope for MVP
- Multi-user authentication / OAuth (single-user local/personal vault first)
- Real-time social media scraping

