# Shipping Deadline Clock - AI Agent Instructions

## Ai Instructions
Don't modify or edit my file without my permission. Always ask first and show me in chat what you want to change.

## Project Overview
This is a standalone e-commerce component that displays real-time shipping deadlines based on the Australia/Sydney timezone. The component is implemented as a single HTML file with embedded JavaScript and CSS, requiring no external dependencies.

## Key Components

### Timezone Handling
- All times must be handled in Australia/Sydney timezone (AEST UTC+10:00 or AEDT UTC+11:00)
- Time display format: 12-hour with AM/PM (e.g., "3:30:00 PM")
- Timezone label must dynamically update between AEST/AEDT based on offset:
  - AEDT: UTC+11 (offset -660 minutes)
  - AEST: UTC+10 (offset -600 minutes)

### Shipping Logic
1. **Cutoff Time**: Default 12:00 PM AEST/AEDT (customizable)
2. **Message Generation Rules**:
   - Pre-cutoff: "Ships today if ordered in the next XX:XX hours"
   - Post-cutoff: "Ships tomorrow if ordered in the next XX:XX hours"
   - Post-midnight: "Ships on [Day] [Date]" (next business day)
   - Weekend handling: Skip Sunday, show Monday as next shipping day

### Time Formatting Standards
- Use `Date` object with `toLocaleString` for Australia/Sydney timezone
- Hours until deadline: Calculate dynamically (no hardcoding)
- Day/Date format: "[Day] [Date][suffix]" (e.g., "Thursday 18th")
  - Suffixes: "st", "nd", "rd", "th" based on date

### Interface Requirements
1. **Core Display**:
   - Heading: "Shipping Deadline Clock"
   - Real-time clock display
   - Shipping message
   - Explanatory text (italicized, smaller font)

2. **User Controls**:
   - Cutoff time adjuster (default: 12:00 PM)
   - Custom time toggle and input
   - Display toggle button

## CSS Style Guide
- Container: Centered card, light gray background (#f0f0f0)
- Card: White background, 20px padding, rounded corners (10px), subtle shadow
- Typography:
  - Clock: 24px
  - Shipping message: 18px, dark gray (#333)
  - Explanatory text: 14px, gray (#666), italic
- Controls: Vertical layout, 5px spacing

## Development Guidelines
1. **JavaScript Practices**:
   - Use vanilla JavaScript only (no frameworks)
   - Update clock/messages every second when not using custom time
   - Handle timezone transitions automatically
   - Validate shipping calculations match example scenarios exactly

2. **Testing Scenarios**:
   Example date: September 17, 2025 (Wednesday)
   ```
   09:30 AM → "Ships today if ordered in the next 02:30 hours"
   01:00 PM → "Ships tomorrow if ordered in the next 11:00 hours"
   12:30 AM → "Ships on Thursday 18th"
   ```

## File Structure
Single HTML file containing:
- Embedded CSS (`<style>` tag)
- HTML markup (`<div class="container">`)
- Embedded JavaScript (`<script>` tag)

## Important Note
Changes to shipping logic or display format must exactly match the specifications to ensure consistent user experience across all implementations.