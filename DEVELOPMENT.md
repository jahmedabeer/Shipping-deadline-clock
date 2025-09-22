# Shipping Deadline Clock - Development Breakdown

## 1. Core Time Handling

### Timezone Management
```javascript
Input: Date object
Process:
- Create date in Australia/Sydney timezone
- Detect timezone offset
- Determine if AEST (UTC+10) or AEDT (UTC+11)
- Format time in 12-hour format
Output: Formatted time string with correct timezone label
```

### Date Formatting Utils
```javascript
Input: Date object
Process:
- Extract day name and date
- Generate correct suffix (st, nd, rd, th)
- Format full date string
Output: "Thursday 18th" format
```

## 2. Business Logic

### Cutoff Time Calculations
```javascript
Input: 
- Current time (or custom time)
- Cutoff time (default 12:00 PM)

Process:
1. Before Cutoff:
   - Calculate remaining hours/minutes until cutoff
   - Format: "Ships today if ordered in the next XX:XX hours"

2. After Cutoff, Before Midnight:
   - Calculate remaining hours/minutes until midnight
   - Format: "Ships tomorrow if ordered in the next XX:XX hours"

3. After Midnight or Weekend:
   - Determine next business day (skip Sunday)
   - Format: "Ships on [Day] [Date]"

Output: 
- Shipping message
- Explanatory text
```

### Business Day Calculator
```javascript
Input: Date object
Process:
- Check if weekend (Saturday/Sunday)
- If Sunday, move to Monday
- If after cutoff, move to next business day
Output: Next valid shipping date
```

## 3. UI Integration

### Clock Display
```javascript
Components:
- Real-time clock update (1-second interval)
- Timezone label (AEST/AEDT)
- Shipping message
- Explanatory text
```

### User Controls
```javascript
Features:
1. Cutoff Time
   - Input validation
   - Immediate recalculation

2. Custom Time/Date
   - Enable/disable inputs
   - Update display
   - Maintain timezone

3. Display Toggle
   - Show/hide components
   - Update button text
```

## Implementation Order

### Phase 1: Basic Setup
1. Create timezone utility functions
2. Implement date formatting
3. Test with current time display

### Phase 2: Core Logic
1. Add cutoff time comparison
2. Implement business day calculations
3. Create message generation

### Phase 3: UI Integration
1. Set up real-time updates
2. Add control event listeners
3. Implement display toggle

## Testing Scenarios

### 1. Standard Cases
```
Time: 09:30 AM
Expected: "Ships today if ordered in the next 02:30 hours"

Time: 01:00 PM
Expected: "Ships tomorrow if ordered in the next 11:00 hours"

Time: 12:30 AM
Expected: "Ships on Thursday 18th"
```

### 2. Edge Cases
```
- Midnight transition
- Weekend handling
- Timezone changes (AEST/AEDT)
- Custom time/date combinations
```