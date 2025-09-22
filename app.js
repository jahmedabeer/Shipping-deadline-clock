// ------- Time and date TIME_CONFIGuration
const TIME_CONFIG = {
    timeOptions: {
        timeZone: 'Australia/Sydney',
        hour12: true,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    },
    timezoneOptions: {
        timeZone: 'Australia/Sydney',
        timeZoneName: 'short'
    },
    dateOptions: {
        timeZone: 'Australia/Sydney',
        weekday: 'long',
        day: 'numeric'
    }
}

//----------- date utilities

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

// Format date as "Thursday 18th"
function formatBusinessDay(date) {
    const formatter = new Intl.DateTimeFormat('en-AU', TIME_CONFIG.dateOptions);
    const parts = formatter.formatToParts(date);
    const weekday = parts.find(p => p.type === 'weekday').value;
    const day = parts.find(p => p.type === 'day').value;
    return `${weekday} ${day}${getDateSuffix(parseInt(day))}`;
}

// Create a Date object with Sydney timezone
function getSydneyDate(customTime = null, customDate = null) {
    const now = new Date();
    let baseDate;

    if (customDate) {
        // Parse custom date (YYYY-MM-DD format)
        const [year, month, day] = customDate.split('-');
        baseDate = new Date(year, month - 1, day);
    } else {
        // Get current Sydney date/time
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
        baseDate = new Date(year, month - 1, day, hour, minute, second);
    }

    // Apply custom time if provided
    if (customTime) {
        const [customHour, customMinute] = customTime.split(':');
        baseDate.setHours(parseInt(customHour), parseInt(customMinute), 0, 0);
    } else if (customDate) {
        // Use current Sydney time if only custom date provided
        const currentSydneyTime = now.toLocaleString("en-AU", {
            timeZone: "Australia/Sydney",
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        const [hour, minute, second] = currentSydneyTime.split(':');
        baseDate.setHours(parseInt(hour), parseInt(minute), parseInt(second));
    }

    return baseDate;
}

// Calculate hours:minutes between two dates
function getHoursBetween(startDate, endDate) {
    const diffMs = endDate - startDate;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

//--------- Business logic

// Get the next business day (skipping Sunday)
function getNextBusinessDay(date) {
    const nextDay = new Date(date);
    nextDay.setDate(date.getDate() + 1);
    
    // If it's Sunday (0), move to Monday
    if (nextDay.getDay() === 0) {
        nextDay.setDate(nextDay.getDate() + 1);
    }
    
    return nextDay;
}

// Parse cutoff time string and apply to date
function parseCutoffTime(timeStr, dateObj) {
    const [cutoffHours, cutoffMinutes] = timeStr.split(':').map(Number);
    const currentHours = dateObj.getHours();
    const currentMinutes = dateObj.getMinutes();
    
    // Create cutoff date starting with the current date
    const cutoffDate = new Date(dateObj);
    cutoffDate.setHours(cutoffHours, cutoffMinutes, 0, 0);
    
    // Special case: Midnight cutoff (00:00)
    if (cutoffHours === 0 && cutoffMinutes === 0) {
        // If current time is PM (after noon), cutoff is at midnight tonight
        if (currentHours >= 12) {
            cutoffDate.setDate(cutoffDate.getDate() + 1);
        }
        // If current time is AM but after midnight, cutoff has already passed
        // No adjustment needed - will be handled by the < comparison
    }
    // Special case: Late night cutoff (23:xx) and current time is early morning
    else if (cutoffHours >= 22 && currentHours < 5) {
        // If cutoff is late night and current time is early morning,
        // the cutoff we're comparing against was yesterday
        cutoffDate.setDate(cutoffDate.getDate() - 1);
    }
    // Regular AM cutoff with PM current time
    else if (cutoffHours < 12 && currentHours >= 12) {
        // If cutoff is morning and current time is afternoon/evening,
        // the cutoff is tomorrow morning
        cutoffDate.setDate(cutoffDate.getDate() + 1);
    }
    
    return cutoffDate;
}

// Generate shipping message based on current time and cutoff
function generateShippingMessage(currentTime, cutoffTime = "12:00") {
    const currentDay = currentTime.getDay(); // 0 = Sunday, 6 = Saturday
    const isWeekend = currentDay === 0 || currentDay === 6;
    const cutoffDate = parseCutoffTime(cutoffTime, currentTime);
    let message = '';

    if (isWeekend) {
        // For weekends, show next business day (Monday)
        const nextBusinessDay = getNextBusinessDay(currentTime);
        message = `Ships on ${formatBusinessDay(nextBusinessDay)}`;
    } else {
        // Simple logic: Before cutoff = "Ships today", After cutoff = "Ships tomorrow" or next business day
        if (currentTime < cutoffDate) {
            // Before cutoff - ships today
            const timeRemaining = getHoursBetween(currentTime, cutoffDate);
            message = `Ships today if ordered in the next ${timeRemaining} hours`;
        } else {
            // After cutoff - ships tomorrow or next business day
            const tomorrow = new Date(currentTime);
            tomorrow.setDate(currentTime.getDate() + 1);
            
            // Check if tomorrow is a weekend
            const tomorrowDay = tomorrow.getDay();
            if (tomorrowDay === 0 || tomorrowDay === 6) {
                // Tomorrow is a weekend - ship on next business day
                const nextBusinessDay = getNextBusinessDay(currentTime);
                message = `Ships on ${formatBusinessDay(nextBusinessDay)}`;
            } else {
                // Tomorrow is a weekday - calculate time until midnight
                const midnight = new Date(currentTime);
                midnight.setDate(midnight.getDate() + 1);
                midnight.setHours(0, 0, 0, 0);
                const timeToMidnight = getHoursBetween(currentTime, midnight);
                message = `Ships tomorrow if ordered in the next ${timeToMidnight} hours`;
            }
        }
    }

    return message;
}

// -------- UI and interaction logic

// Dom elements
const Elements = {
    clock: document.getElementById('clock'),
    shippingMessage: document.getElementById('shipping-message'),
    cutoffTimeInput: document.getElementById('cutoff-time'),
    customDateCheckbox: document.getElementById('use-custom-date'),
    customDateInput: document.getElementById('custom-date'),
    customTimeCheckbox: document.getElementById('use-custom-time'),
    customTimeInput: document.getElementById('custom-time')
};

// Update shipping message display
function updateShippingMessage() {
    let dateToUse;
    
    // Determine which date/time to use based on custom inputs
    if (Elements.customDateCheckbox.checked && Elements.customDateInput.value) {
        const selectedDate = Elements.customDateInput.value;
        const selectedTime = Elements.customTimeCheckbox.checked && Elements.customTimeInput.value ? 
            Elements.customTimeInput.value : null;
        dateToUse = getSydneyDate(selectedTime, selectedDate);
    } else if (Elements.customTimeCheckbox.checked && Elements.customTimeInput.value) {
        dateToUse = getSydneyDate(Elements.customTimeInput.value, null);
    } else {
        dateToUse = getSydneyDate();
    }
    
    // Get cutoff time from input or use default
    const cutoffTime = Elements.cutoffTimeInput.value || "12:00";
    
    // Generate and display the message
    const message = generateShippingMessage(dateToUse, cutoffTime);
    Elements.shippingMessage.textContent = message;
}

// Time utilities 
// : Returns formatted time string in Sydney timezone (e.g., "10:30:00 AM")
const getFormattedTime = () => {
    return new Date().toLocaleString('en-AU', TIME_CONFIG.timeOptions)
}

// Detects current Sydney timezone (AEST/AEDT)
const getTimezone = () => {
    const formatter = new Intl.DateTimeFormat('en-AU', TIME_CONFIG.timezoneOptions)
    return formatter.format(new Date()).includes('AEDT') ? 'AEDT' : 'AEST'
}

// Updates clock display with current time and timezone
const updateClock = () => {
    const time = getFormattedTime()
    const timezone = getTimezone()
    Elements.clock.textContent = `Current time: ${timezone} (${time})`
}

// Add event listeners
function setupEventListeners() {
    // Cutoff time change
    Elements.cutoffTimeInput.addEventListener('change', updateShippingMessage);
    
    // Custom date handling
    Elements.customDateCheckbox.addEventListener('change', (e) => {
        Elements.customDateInput.disabled = !e.target.checked;
        updateShippingMessage();
    });
    
    Elements.customDateInput.addEventListener('change', updateShippingMessage);
    
    // Custom time handling
    Elements.customTimeCheckbox.addEventListener('change', (e) => {
        Elements.customTimeInput.disabled = !e.target.checked;
        updateShippingMessage();
    });
    
    Elements.customTimeInput.addEventListener('change', updateShippingMessage);
}

// Initialize the app
function init() {
    // Set default cutoff time (12:00 PM)
    Elements.cutoffTimeInput.value = "12:00";
    
    // Initialize clock
    updateClock();
    setInterval(updateClock, 1000);
    
    // Set up event listeners
    setupEventListeners();
    
    // Initialize shipping message
    updateShippingMessage();
    
    // Update shipping message every minute
    setInterval(updateShippingMessage, 60000);
}

// Start the app
init();



