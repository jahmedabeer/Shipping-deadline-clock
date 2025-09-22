// Initialize Day.js plugins
dayjs.extend(dayjs_plugin_utc);
dayjs.extend(dayjs_plugin_timezone);

//----------- Date utilities

// Date suffix helper (1st, 2nd, 3rd, etc.)
function getDateSuffix(day) {
    if (day > 3 && day < 21) return 'th'; // Special case: 4th through 20th all use "th"
    switch (day % 10) {
        case 1: return 'st';  // Numbers ending in 1 (like 1, 21, 31) use "st"
        case 2: return 'nd';  // Numbers ending in 2 (like 2, 22) use "nd"
        case 3: return 'rd';  // Numbers ending in 3 (like 3, 23) use "rd"
        default: return 'th';
    }
}

// Format date as "Thursday 18th" using Day.js
function formatBusinessDay(date) {
    const dayJsDate = dayjs(date);
    const weekday = dayJsDate.format('dddd'); // Full weekday name
    const day = dayJsDate.date(); // Day of month (1-31)
    return `${weekday} ${day}${getDateSuffix(parseInt(day))}`;
}

// Get Sydney current date/time
function getSydneyDate() {
    return dayjs().tz('Australia/Sydney');
}

// Calculate hours:minutes between two dates using Day.js
function getHoursBetween(startDate, endDate) {
    // Ensure both dates are Day.js objects and remove seconds/milliseconds
    const start = dayjs(startDate).second(0).millisecond(0);
    const end = dayjs(endDate).second(0).millisecond(0);
    
    // Calculate difference in milliseconds
    const diffMs = end.diff(start);
    
    // Calculate hours and minutes
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    // Format as "HH:MM"
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

//--------- Business logic

// Get the next business day (skipping weekends) using Day.js
function getNextBusinessDay(date) {
    let nextDay = dayjs(date).add(1, 'day');
    
    // Skip weekend days (continue until we find a weekday)
    while (nextDay.day() === 0 || nextDay.day() === 6) {
        nextDay = nextDay.add(1, 'day');
    }
    
    return nextDay;
}

// Parse cutoff time string and apply to date using Day.js
function parseCutoffTime(timeStr, dateObj) {
    // Parse cutoff time components
    const [cutoffHours, cutoffMinutes] = timeStr.split(':').map(Number);
    
    // Convert input date to Day.js object
    const currentDate = dayjs(dateObj);
    const currentHours = currentDate.hour();
    
    // Create cutoff date by setting hours/minutes on the current date
    let cutoffDate = currentDate.hour(cutoffHours).minute(cutoffMinutes).second(0);
    
    // Special case: Midnight cutoff (00:00)
    if (cutoffHours === 0 && cutoffMinutes === 0) {
        // If current time is PM (after noon), cutoff is at midnight tonight
        if (currentHours >= 12) {
            cutoffDate = cutoffDate.add(1, 'day');
        }
    }
    // Special case: Late night cutoff (23:xx) and current time is early morning
    else if (cutoffHours >= 22 && currentHours < 5) {
        // If cutoff is late night and current time is early morning, the cutoff was yesterday
        cutoffDate = cutoffDate.subtract(1, 'day');
    }
    // Regular AM cutoff with PM current time
    else if (cutoffHours < 12 && currentHours >= 12) {
        // If cutoff is morning and current time is afternoon/evening, the cutoff is tomorrow
        cutoffDate = cutoffDate.add(1, 'day');
    }
    
    return cutoffDate;
}

// Generate shipping message based on current time and cutoff using Day.js
function generateShippingMessage(cutoffTime = "12:00", forceTomorrow = false) {
    const currentDate = getSydneyDate();
    const currentDay = currentDate.day(); // 0 = Sunday, 6 = Saturday
    const isWeekend = currentDay === 0 || currentDay === 6;
    const cutoffDate = parseCutoffTime(cutoffTime, currentDate);
    let message = '';

    if (isWeekend) {
        // For weekends, show next business day (Monday)
        const nextBusinessDay = getNextBusinessDay(currentDate);
        message = `Ships on ${formatBusinessDay(nextBusinessDay)}`;
    } else {
        // After cutoff or force tomorrow enabled - ships tomorrow or next business day
        if (forceTomorrow || !currentDate.isBefore(cutoffDate)) {
            const tomorrow = currentDate.add(1, 'day');
            
            // Check if tomorrow is a weekend
            const tomorrowDay = tomorrow.day();
            if (tomorrowDay === 0 || tomorrowDay === 6) {
                // Tomorrow is a weekend - ship on next business day
                const nextBusinessDay = getNextBusinessDay(currentDate);
                message = `Ships on ${formatBusinessDay(nextBusinessDay)}`;
            } else {
                // Tomorrow is a weekday - show the day and date
                message = `Ships Tomorrow (${formatBusinessDay(tomorrow)})`;
            }
        } else {
            // Before cutoff and not forcing tomorrow - ships today
            const timeRemaining = getHoursBetween(currentDate, cutoffDate);
            message = `Ships today if ordered in the next ${timeRemaining} hours`;
        }
    }

    return message;
}

// -------- UI and interaction logic

// Dom elements
const ShippingDeadline = {
    // DOM elements
    elements: {
        shippingMessage: document.getElementById('shipping-message'),
        cutoffTimeInput: document.getElementById('cutoff-time'),
        forceTomorrowCheckbox: document.getElementById('force-tomorrow-shipping')
    },
    
    // Update shipping message display
    updateShippingMessage() {
        // Get cutoff time from input or use default
        const cutoffTime = this.elements.cutoffTimeInput.value || "12:00";
        
        // Get force tomorrow setting
        const forceTomorrow = this.elements.forceTomorrowCheckbox.checked;
        
        // Generate and display the message
        const message = generateShippingMessage(cutoffTime, forceTomorrow);
        this.elements.shippingMessage.textContent = message;
    },
    
    
    // Initialize the shipping deadline display
    init() {
        // Set default cutoff time (12:00 PM)
        this.elements.cutoffTimeInput.value = "12:00";
        
        this.elements.cutoffTimeInput.addEventListener('change', () => this.updateShippingMessage());
        this.elements.forceTomorrowCheckbox.addEventListener('change', () => this.updateShippingMessage());
        
        // Initialize shipping message
        this.updateShippingMessage();
        
        // Update shipping message every minute
        setInterval(() => this.updateShippingMessage(), 60000);
    }
};

// Start the app
ShippingDeadline.init();
