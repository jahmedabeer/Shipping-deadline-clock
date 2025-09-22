// Initialize Day.js plugins
dayjs.extend(dayjs_plugin_utc);
dayjs.extend(dayjs_plugin_timezone);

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

// Format date as "Thursday 18th" using Day.js
function formatBusinessDay(date) {
    // Ensure it's a Day.js object
    const dayJsDate = dayjs(date);
    
    // Get the weekday and day using Day.js methods
    const weekday = dayJsDate.format('dddd'); // Full weekday name
    const day = dayJsDate.date(); // Day of month (1-31)

    return `${weekday} ${day}${getDateSuffix(parseInt(day))}`;
}

// Create a Day.js object with Sydney timezone
function getSydneyDate(customTime = null, customDate = null) {
    let sydneyDate;

    if (customDate) {
        // Parse custom date (YYYY-MM-DD format) with Sydney timezone
        sydneyDate = dayjs.tz(customDate, 'Australia/Sydney');
    } else {
        // Get current Sydney date/time using Day.js timezone plugin
        sydneyDate = dayjs().tz('Australia/Sydney');
    }

    // Apply custom time if provided
    if (customTime) {
        const [customHour, customMinute] = customTime.split(':');
        sydneyDate = sydneyDate.hour(parseInt(customHour)).minute(parseInt(customMinute)).second(0);
    } else if (customDate) {
        // Use current Sydney time if only custom date provided
        const currentSydneyTime = dayjs().tz('Australia/Sydney');
        sydneyDate = sydneyDate
            .hour(currentSydneyTime.hour())
            .minute(currentSydneyTime.minute())
            .second(currentSydneyTime.second());
    }

    // Return Day.js object with Sydney timezone
    return sydneyDate;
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

// Get the next business day (skipping Sunday) using Day.js
function getNextBusinessDay(date) {
    // Convert to Day.js object
    let nextDay = dayjs(date).add(1, 'day');
    
    // Skip weekend days (continue until we find a weekday)
    while (nextDay.day() === 0 || nextDay.day() === 6) {
        nextDay = nextDay.add(1, 'day');
    }
    
    // Return Day.js object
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
    let cutoffDate = dayjs(dateObj).hour(cutoffHours).minute(cutoffMinutes).second(0);
    
    // Special case: Midnight cutoff (00:00)
    if (cutoffHours === 0 && cutoffMinutes === 0) {
        // If current time is PM (after noon), cutoff is at midnight tonight
        if (currentHours >= 12) {
            cutoffDate = cutoffDate.add(1, 'day');
        }
        // If current time is AM but after midnight, cutoff has already passed, No adjustment needed - will be handled by the < comparison
    }
    // Special case: Late night cutoff (23:xx) and current time is early morning
    else if (cutoffHours >= 22 && currentHours < 5) {
        // If cutoff is late night and current time is early morning, the cutoff we're comparing against was yesterday
        cutoffDate = cutoffDate.subtract(1, 'day');
    }
    // Regular AM cutoff with PM current time
    else if (cutoffHours < 12 && currentHours >= 12) {
        // If cutoff is morning and current time is afternoon/evening, the cutoff is tomorrow morning
        cutoffDate = cutoffDate.add(1, 'day');
    }
    
    // Return Day.js object
    return cutoffDate;
}

// Generate shipping message based on current time and cutoff using Day.js
function generateShippingMessage(currentTime, cutoffTime = "12:00", forceTomorrow = false) {
    const currentDate = dayjs(currentTime);
    const currentDay = currentDate.day(); // 0 = Sunday, 6 = Saturday
    const isWeekend = currentDay === 0 || currentDay === 6;
    
    // Get cutoff date as a Day.js object
    const cutoffDate = parseCutoffTime(cutoffTime, currentTime);
    let message = '';

    if (isWeekend) {
        // For weekends, show next business day (Monday)
        const nextBusinessDay = getNextBusinessDay(currentTime);
        message = `Ships on ${formatBusinessDay(nextBusinessDay)}`;
    } else {
        // Check if force tomorrow is enabled
        if (forceTomorrow || !currentDate.isBefore(cutoffDate)) {
            // After cutoff or force tomorrow enabled - ships tomorrow or next business day
            const tomorrow = currentDate.add(1, 'day');
            
            // Check if tomorrow is a weekend
            const tomorrowDay = tomorrow.day();
            if (tomorrowDay === 0 || tomorrowDay === 6) {
                // Tomorrow is a weekend - ship on next business day
                const nextBusinessDay = getNextBusinessDay(currentTime);
                message = `Ships on ${formatBusinessDay(nextBusinessDay)}`;
            } else {
                // Tomorrow is a weekday - show the day and date
                message = `Ships Tomorrow (${formatBusinessDay(tomorrow)})`;
            }
        } else {
            // Before cutoff and not forcing tomorrow - ships today
            const timeRemaining = getHoursBetween(currentTime, cutoffDate);
            message = `Ships today if ordered in the next ${timeRemaining} hours`;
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
    customTimeInput: document.getElementById('custom-time'),
    forceTomorrowCheckbox: document.getElementById('force-tomorrow-shipping')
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
    
    // Get force tomorrow setting
    const forceTomorrow = Elements.forceTomorrowCheckbox.checked;
    
    // Generate and display the message
    const message = generateShippingMessage(dateToUse, cutoffTime, forceTomorrow);
    Elements.shippingMessage.textContent = message;
}

// Time utilities 
// : Returns formatted time string in Sydney timezone (e.g., "10:30:00 AM")
const getFormattedTime = () => {
    // Use Day.js with timezone plugin to get Sydney time
    return dayjs().tz('Australia/Sydney').format('hh:mm:ss A');
}

// Detects current Sydney timezone (AEST/AEDT)
const getTimezone = () => {
    // Use Day.js timezone plugin to get the offset in minutes
    const offset = dayjs().tz('Australia/Sydney').utcOffset();
    
    // Determine if it's AEST or AEDT based on the offset | AEST is UTC+10 (600 minutes), AEDT is UTC+11 (660 minutes)
    return offset === 660 ? 'AEDT' : 'AEST';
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
    
    // Force tomorrow shipping handling
    Elements.forceTomorrowCheckbox.addEventListener('change', updateShippingMessage);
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