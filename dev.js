// DEV.JS - Shipping Deadline Clock Development Environment
console.log("=== DEV.JS LOG: Experimental file loaded ===\n\n");

(function() {
    // getting and displaying the current time in Sydney timezone
    const options = {
        timeZone: 'Australia/Sydney',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true // for 12-hour format
    }
    const ClockElement = document.getElementById('clock');
    const customDateCheckbox = document.getElementById('use-custom-date');
    const customDateInput = document.getElementById('custom-date');
    const useCustomTimeCheckbox = document.getElementById('use-custom-time');
    const customTimeInput = document.getElementById('custom-time');
    

    // detect if it's AEST or AEDT
    const timeFormat = new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney',
        timeZoneName: 'short'
    })
    const zonedTime = timeFormat.format(new Date()).includes('AEDT') ? 'AEDT' : 'AEST'

    const updateClock = () => {
        const auTime = new Date().toLocaleString('en-AU', options)
        ClockElement.textContent = `Current time: ${auTime} (${zonedTime})`
    }

    // Run immediately and then every second
    updateClock(); setInterval(updateClock, 1000)

    // Add evernt listener to customDatecheckbox
    customDateCheckbox.addEventListener('change', (e) => {
        // customDateInput.disabled = !e.target.checked

        if (e.target.checked) {
            customDateInput.disabled = false;  // Enable input when checked
        } else {
            customDateInput.disabled = true;   // Disable input when unchecked
        }
        // console.log("Checkbox changed:", e.target.checked);
    })

    // Handle custom time changes
    useCustomTimeCheckbox.addEventListener('change', (e) => {
        customTimeInput.disabled = !e.target.checked
    });

    // date suffix function
    function getDateSuffix(day) {
        if (day > 3 && day < 21) return 'th'; // Special case: 4th through 20th all use "th"
        switch (day % 10){
            case 1: return 'st';  // Numbers ending in 1 (like 1, 21, 31) use "st"
            case 2: return 'nd';  // Numbers ending in 2 (like 2, 22) use "nd"
            case 3: return 'rd';  // Numbers ending in 3 (like 3, 23) use "rd"
            default: return 'th';
        }
    }

    //  create formatted dates with day name like "Thursday 18th"
    function formatBusinessDay(date){
        const formatter = new Intl.DateTimeFormat('en-AU', {
            timeZone: 'Australia/Sydney',
            weekday: 'long',
            day: 'numeric'
        })

        const parts = formatter.formatToParts(date);
        const weekday = parts.find(p => p.type === 'weekday').value;
        const day = parts.find(p => p.type === 'day').value;
        return `${weekday} ${day}${getDateSuffix(parseInt(day))}`
    }

    // console.log(formatBusinessDay(new Date()))


    // Create a Date object for Sydney timezone
    function getSydneyDate(customTime = null,customDate = null) {
        const now = new Date();
        let baseDate;

        if (customDate) {
            // Parse custom date (YYYY-MM-DD format)
            const [year, month, day] = customDate.split('-');
            baseDate = new Date(year, month - 1, day);
        }
        else {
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


        // If using custom time, replace the time component
        if (customTime) {
            const [customHour, customMinute] = customTime.split(':');
            baseDate.setHours(parseInt(customHour), parseInt(customMinute), 0, 0);
        } else if (customDate) {
            // If using custom date but not custom time, set to current time in Sydney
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

    function getNextBusinessDay(date) {
        const nextDay = new Date(date);
        nextDay.setDate(date.getDate() + 1);
        
        // If it's Sunday (0), move to Monday
        if (nextDay.getDay() === 0) {
            nextDay.setDate(nextDay.getDate() + 1);
        }
        
        return nextDay;
    }

    // calculate hours and minutes between two dates
    function getHoursBetween(startDate, endDate) {
        const diffMs = endDate - startDate;
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
    }

    // parse cutoff time
    function parseCutoffTime(timeStr, dateObj){
        const [hours, minutes] = timeStr.split(':').map(Number);
        const cutoffDate = new Date(dateObj);
        cutoffDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        return cutoffDate;
    }

    
    // generate shipping message
    function generateShippingMessage(currentTime, cutoffTime = "12:00") {
        const currentDay = currentTime.getDay(); // 0 = Sunday, 6 = Saturday
        const isWeekend = currentDay === 0 || currentDay === 6;
        const cutoffDate = parseCutoffTime(cutoffTime, currentTime);

        if(isWeekend) {
            console.log("It's the weekend. No shipping today.");
        }else{
            // Weekday logic
            const midnight = new Date(currentTime);
            midnight.setDate(midnight.getDate() + 1);
            midnight.setHours(0, 0, 0, 0);

            // Before cutoff - ship today
            if(currentTime < cutoffDate){
                console.log(`Ships today if ordered in the next ${getHoursBetween(currentTime, cutoffDate)} hours`);
            }
            //After cutoff but before midnight - ships tomorrow
            else if(currentTime < midnight){
                const timeToMidnight = getHoursBetween(currentTime, midnight);
                console.log(`Ships tomorrow if ordered in the next: ${timeToMidnight} hours`);
            }
            else{
                // After midnight - ship next business day
                const nextBusinessDay = getNextBusinessDay(currentTime);
                console.log(`Ships on next business day: ${formatBusinessDay(nextBusinessDay)}`);
            }
        }

        // console.log(currentDay)
        return currentDay; // Return the day number
    }

    // For when user selects a date
    customDateInput.addEventListener('change', (e) => {
        const selectedDate = e.target.value; // Format: "YYYY-MM-DD"
        const customDate = getSydneyDate(null,selectedDate)
        const timezone = timeFormat.format(new Date(selectedDate)).includes('AEDT') ? 'AEDT' : 'AEST';
        
        generateShippingMessage(customDate)
        // const dayOfWeek = generateShippingMessage(customDate)
        // console.log(`Selected date: ${selectedDate}, Day: ${dayOfWeek}, Timezone: ${timezone}`);
    });

    // For when user selects a time
    customTimeInput.addEventListener('change', (e) => {
        const selectedTime = e.target.value; // Format: "HH:MM"
        
        // If a custom date is also selected, use that date with the selected time
        if (customDateCheckbox.checked && customDateInput.value) {
            const dateWithCustomTime = getSydneyDate(selectedTime, customDateInput.value);
            console.log("Date with custom time:", dateWithCustomTime);
            generateShippingMessage(dateWithCustomTime);
        } else {
            // Otherwise, use current date with the selected time
            const todayWithCustomTime = getSydneyDate(selectedTime, null);
            console.log("Today with custom time:", todayWithCustomTime);
            generateShippingMessage(todayWithCustomTime);
        }
    });


})(); // End of IIFE