# Shipping Deadline Clock - Implementation Steps

## 1. Date Utilities

### A. Sydney Timezone Helper
Create a function to ensure all date operations use Sydney timezone:
```javascript
function getSydneyDate() {
    // Get current Sydney date/time
    const now = new Date();
    const sydneyTimeString = now.toLocaleString("en-AU", {
        timeZone: "Australia/Sydney",
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });

    // Parse the Sydney time string
    const [datePart, timePart] = sydneyTimeString.split(', ');
    const [day, month, year] = datePart.split('/');
    const [hour, minute, second] = timePart.split(':');
    
    // Create a new date object with Sydney time
    return new Date(year, month - 1, day, hour, minute, second);
}
```

### B. Date Suffix Generator
Add a function that returns the appropriate suffix for a date:
```javascript
function getDateSuffix(day) {
    if (day > 3 && day < 21) return 'th';
    switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
    }
}
```

### B. Format Date with Day Name
Create a function to format dates as "Thursday 18th":
```javascript
function formatBusinessDay(date) {
    const formatter = new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney',
        weekday: 'long',
        day: 'numeric'
    });
    const parts = formatter.formatToParts(date);
    const weekday = parts.find(part => part.type === 'weekday').value;
    const day = parts.find(part => part.type === 'day').value;
    return `${weekday} ${day}${getDateSuffix(parseInt(day))}`;
}
```

## 2. Time Calculations

### A. Calculate Hours Between Times
Function to return time difference in HH:MM format:
```javascript
function getHoursBetween(startDate, endDate) {
    const diffMs = endDate - startDate;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}
```

### B. Next Business Day Calculator
Function to determine the next valid shipping day (skipping Sunday):
```javascript
function getNextBusinessDay(date) {
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    
    // If it's Sunday (0), move to Monday
    if (nextDay.getDay() === 0) {
        nextDay.setDate(nextDay.getDate() + 1);
    }
    
    return nextDay;
}
```

## 3. Shipping Logic

### A. Cutoff Time Parser
Convert string time to Date object:
```javascript
function parseCutoffTime(timeStr, dateObj) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const cutoffDate = new Date(dateObj);
    cutoffDate.setHours(hours, minutes, 0, 0);
    return cutoffDate;
}
```

### B. Shipping Message Generator
Core function to generate the appropriate shipping message:
```javascript
function generateShippingMessage(date, cutoffTime = "12:00") {
    const currentDate = new Date(date);
    const cutoffDate = parseCutoffTime(cutoffTime, currentDate);
    
    // Before cutoff - ships today
    if (currentDate < cutoffDate) {
        return `Ships today if ordered in the next ${getHoursBetween(currentDate, cutoffDate)} hours`;
    }
    
    // After cutoff - check next day
    const midnight = new Date(currentDate);
    midnight.setDate(midnight.getDate() + 1);
    midnight.setHours(0, 0, 0, 0);
    
    // After cutoff but before midnight - ships tomorrow
    if (currentDate.getDate() === cutoffDate.getDate()) {
        const nextCutoff = parseCutoffTime(cutoffTime, midnight);
        return `Ships tomorrow if ordered in the next ${getHoursBetween(currentDate, nextCutoff)} hours`;
    }
    
    // After midnight - ships on next business day
    const nextBusinessDay = getNextBusinessDay(currentDate);
    return `Ships on ${formatBusinessDay(nextBusinessDay)}`;
}
```

## 4. UI Integration

### A. Add Constants and Elements
```javascript
// Default cutoff time (12:00 PM Sydney time)
const DEFAULT_CUTOFF_TIME = '12:00';
const cutoffTimeInput = document.getElementById('cutoff-time');
const shippingMessageElement = document.getElementById('shipping-message');
```

### B. Update Clock Function
Extend the updateClock function to also update shipping message:
```javascript
const updateClock = () => {
    const now = new Date();
    const auTime = now.toLocaleString('en-AU', options);
    const cutoffTime = cutoffTimeInput.value || DEFAULT_CUTOFF_TIME;
    
    // Update clock display
    ClockElement.textContent = `Current time: ${zonedTime} ${auTime}`;
    
    // Update shipping message
    if (!customDateCheckbox.checked) {
        const message = generateShippingMessage(now, cutoffTime);
        shippingMessageElement.textContent = message;
    }
}
```

### C. Custom Date Handler
Update the custom date event listener:
```javascript
customDateInput.addEventListener('change', (e) => {
    const selectedDate = e.target.value; // Format: "YYYY-MM-DD"
    const dateObj = new Date(selectedDate);
    const timezone = timeFormat.format(dateObj).includes('AEDT') ? 'AEDT' : 'AEST';
    const cutoffTime = cutoffTimeInput.value || DEFAULT_CUTOFF_TIME;
    
    // Update shipping message for custom date
    const message = generateShippingMessage(dateObj, cutoffTime);
    shippingMessageElement.textContent = message;
    
    console.log(`Selected date: ${selectedDate}, Timezone: ${timezone}, Message: ${message}`);
});
```

### D. Cutoff Time Adjuster
Add event listener for cutoff time changes:
```javascript
cutoffTimeInput.addEventListener('change', (e) => {
    // Trigger clock update to refresh shipping message with new cutoff time
    updateClock();
});
```

## 5. Testing Scenarios

Test these scenarios to ensure correct behavior:

1. **Time: 9:30 AM**
   - Expected: "Ships today if ordered in the next 02:30 hours"

2. **Time: 1:00 PM**
   - Expected: "Ships tomorrow if ordered in the next 11:00 hours"

3. **Time: 12:30 AM**
   - Expected: "Ships on [Next Business Day]"

4. **Weekend Handling**
   - Saturday: Next business day should be Monday
   - Sunday: Next business day should be Monday

5. **Timezone Transitions**
   - Test dates during AEST/AEDT transitions