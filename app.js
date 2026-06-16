// ===== STATE MANAGEMENT =====
let priceChart = null;
let volumeChart = null;
let stockData = {
    prices: [],
    volumes: [],
    dates: [],
    ma7: [],
    ma20: []
};

// ===== DOM ELEMENTS =====
const stockSymbolInput = document.getElementById('stockSymbol');
const simulationDaysInput = document.getElementById('simulationDays');
const initialPriceInput = document.getElementById('initialPrice');
const volatilityInput = document.getElementById('volatility');
const analyzeBtn = document.getElementById('analyzeBtn');
const resetBtn = document.getElementById('resetBtn');
const signalBox = document.getElementById('signalBox');

// ===== EVENT LISTENERS =====
analyzeBtn.addEventListener('click', handleAnalyze);
resetBtn.addEventListener('click', handleReset);

// ===== MAIN FUNCTIONS =====

/**
 * Generate random walk stock prices with drift
 */
function generateStockPrices(initialPrice, days, volatility, drift = 0.0001) {
    const prices = [initialPrice];
    const volumes = [];
    
    for (let i = 1; i < days; i++) {
        // Random walk with drift model
        const randomChange = (Math.random() - 0.5) * 2; // -1 to 1
        const changePercent = (drift + randomChange * (volatility / 100));
        const newPrice = prices[i - 1] * (1 + changePercent);
        
        prices.push(Math.max(newPrice, initialPrice * 0.5)); // Prevent negative prices
        
        // Generate volume (random between 1000 and 10000)
        volumes.push(Math.floor(Math.random() * 9000) + 1000);
    }
    
    return { prices, volumes };
}

/**
 * Calculate moving averages
 */
function calculateMovingAverages(prices, period) {
    const ma = [];
    
    for (let i = 0; i < prices.length; i++) {
        if (i < period - 1) {
            ma.push(null);
        } else {
            const slice = prices.slice(i - period + 1, i + 1);
            const average = slice.reduce((a, b) => a + b) / period;
            ma.push(average);
        }
    }
    
    return ma;
}

/**
 * Generate trading signal based on MA crossover strategy
 */
function generateTradingSignal(prices, ma7, ma20) {
    const lastPrice = prices[prices.length - 1];
    const lastMA7 = ma7[ma7.length - 1];
    const lastMA20 = ma20[ma20.length - 1];
    
    if (!lastMA7 || !lastMA20) {
        return { signal: 'HOLD', reasoning: 'Not enough data for signal generation.' };
    }
    
    // Previous values for crossover detection
    const prevMA7 = ma7[ma7.length - 2];
    const prevMA20 = ma20[ma20.length - 2];
    
    let signal = 'HOLD';
    let reasoning = '';
    
    // MA Crossover Strategy
    if (prevMA7 <= prevMA20 && lastMA7 > lastMA20) {
        signal = 'BUY';
        reasoning = `Golden Cross detected! 7-day MA (${lastMA7.toFixed(2)}) crossed above 20-day MA (${lastMA20.toFixed(2)}). Strong uptrend signal.`;
    } else if (prevMA7 >= prevMA20 && lastMA7 < lastMA20) {
        signal = 'SELL';
        reasoning = `Death Cross detected! 7-day MA (${lastMA7.toFixed(2)}) crossed below 20-day MA (${lastMA20.toFixed(2)}). Downtrend signal.`;
    } else if (lastMA7 > lastMA20) {
        signal = 'BUY';
        reasoning = `Price above both MAs. 7-day MA (${lastMA7.toFixed(2)}) is above 20-day MA (${lastMA20.toFixed(2)}). Maintain uptrend.`;
    } else if (lastMA7 < lastMA20) {
        signal = 'SELL';
        reasoning = `Price below both MAs. 7-day MA (${lastMA7.toFixed(2)}) is below 20-day MA (${lastMA20.toFixed(2)}). Downtrend confirmed.`;
    } else {
        signal = 'HOLD';
        reasoning = 'Moving averages are converging. Wait for a clearer signal.';
    }
    
    return { signal, reasoning };
}

/**
 * Generate date labels
 */
function generateDateLabels(days) {
    const dates = [];
    const startDate = new Date();
    
    for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);
        dates.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    }
    
    return dates;
}

/**
 * Update statistics display
 */
function updateStatistics(prices, ma7, ma20) {
    const currentPrice = prices[prices.length - 1];
    const initialPrice = prices[0];
    const priceChange = currentPrice - initialPrice;
    const percentChange = ((priceChange / initialPrice) * 100).toFixed(2);
    
    document.getElementById('currentPrice').textContent = `$${currentPrice.toFixed(2)}`;
    document.getElementById('ma7').textContent = `$${ma7[ma7.length - 1]?.toFixed(2) || 'N/A'}`;
    document.getElementById('ma20').textContent = `$${ma20[ma20.length - 1]?.toFixed(2) || 'N/A'}`;
    
    const priceChangeEl = document.getElementById('priceChange');
    priceChangeEl.textContent = `${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)} (${percentChange}%)`;
    priceChangeEl.classList.toggle('positive', priceChange >= 0);
    priceChangeEl.classList.toggle('negative', priceChange < 0);
    
    document.getElementById('minPrice').textContent = `$${Math.min(...prices).toFixed(2)}`;
    document.getElementById('maxPrice').textContent = `$${Math.max(...prices).toFixed(2)}`;
}

/**
 * Update trading signal display
 */
function updateSignalDisplay(signal, reasoning) {
    const signalClass = `signal-${signal.toLowerCase()}`;
    
    signalBox.innerHTML = `
        <div class="signal-result fade-in">
            <div class="signal-badge ${signalClass}">${signal}</div>
            <div class="signal-reasoning">${reasoning}</div>
        </div>
    `;
}

/**
 * Create or update price chart
 */
function updatePriceChart(dates, prices, ma7, ma20) {
    const ctx = document.getElementById('priceChart').getContext('2d');
    
    if (priceChart) {
        priceChart.destroy();
    }
    
    priceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'Stock Price',
                    data: prices,
                    borderColor: '#1e40af',
                    backgroundColor: 'rgba(30, 64, 175, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                },
                {
                    label: '7-Day MA',
                    data: ma7,
                    borderColor: '#f59e0b',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    pointRadius: 0,
                    borderDash: [5, 5],
                },
                {
                    label: '20-Day MA',
                    data: ma20,
                    borderColor: '#ef4444',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    pointRadius: 0,
                    borderDash: [5, 5],
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        font: { size: 12, weight: 'bold' },
                        padding: 15,
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 12 },
                    cornerRadius: 4,
                    displayColors: true,
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        drawBorder: true,
                        color: 'rgba(0, 0, 0, 0.05)',
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toFixed(0);
                        }
                    }
                },
                x: {
                    grid: {
                        display: false,
                    }
                }
            }
        }
    });
}

/**
 * Create or update volume chart
 */
function updateVolumeChart(dates, prices, volumes) {
    const ctx = document.getElementById('volumeChart').getContext('2d');
    
    // Determine colors based on price movement
    const colors = volumes.map((vol, i) => {
        if (i === 0) return '#3b82f6';
        return prices[i] > prices[i - 1] ? '#3b82f6' : '#ef4444';
    });
    
    if (volumeChart) {
        volumeChart.destroy();
    }
    
    volumeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'Trading Volume',
                    data: volumes,
                    backgroundColor: colors,
                    borderColor: 'transparent',
                    borderRadius: 3,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'x',
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        font: { size: 12, weight: 'bold' },
                        padding: 15,
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 12 },
                    cornerRadius: 4,
                    callbacks: {
                        label: function(context) {
                            return 'Volume: ' + context.parsed.y.toLocaleString();
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        drawBorder: true,
                        color: 'rgba(0, 0, 0, 0.05)',
                    },
                    ticks: {
                        callback: function(value) {
                            return value.toLocaleString();
                        }
                    }
                },
                x: {
                    grid: {
                        display: false,
                    }
                }
            }
        }
    });
}

/**
 * Main analysis handler
 */
function handleAnalyze() {
    // Get input values
    const symbol = stockSymbolInput.value.toUpperCase() || 'STOCK';
    const days = parseInt(simulationDaysInput.value) || 100;
    const initialPrice = parseFloat(initialPriceInput.value) || 100;
    const volatility = parseFloat(volatilityInput.value) || 2.5;
    
    // Validate inputs
    if (days < 30 || days > 365) {
        alert('Simulation days must be between 30 and 365');
        return;
    }
    
    if (initialPrice <= 0) {
        alert('Initial price must be greater than 0');
        return;
    }
    
    if (volatility <= 0 || volatility > 50) {
        alert('Volatility must be between 0.1% and 50%');
        return;
    }
    
    // Disable button and show loading state
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = 'Analyzing...';
    
    // Simulate processing delay
    setTimeout(() => {
        try {
            // Generate stock prices
            const { prices, volumes } = generateStockPrices(initialPrice, days, volatility);
            
            // Calculate moving averages
            const ma7 = calculateMovingAverages(prices, 7);
            const ma20 = calculateMovingAverages(prices, 20);
            
            // Generate dates
            const dates = generateDateLabels(days);
            
            // Store data
            stockData = { prices, volumes, dates, ma7, ma20 };
            
            // Update charts
            updatePriceChart(dates, prices, ma7, ma20);
            updateVolumeChart(dates, prices, volumes);
            
            // Update statistics
            updateStatistics(prices, ma7, ma20);
            
            // Generate and display signal
            const { signal, reasoning } = generateTradingSignal(prices, ma7, ma20);
            updateSignalDisplay(signal, reasoning);
            
            // Re-enable button
            analyzeBtn.disabled = false;
            analyzeBtn.textContent = 'Analyze Stock';
            
        } catch (error) {
            console.error('Analysis error:', error);
            alert('An error occurred during analysis. Please try again.');
            analyzeBtn.disabled = false;
            analyzeBtn.textContent = 'Analyze Stock';
        }
    }, 300);
}

/**
 * Reset all data and charts
 */
function handleReset() {
    // Reset inputs
    stockSymbolInput.value = 'AAPL';
    simulationDaysInput.value = 100;
    initialPriceInput.value = 150;
    volatilityInput.value = 2.5;
    
    // Clear charts
    if (priceChart) {
        priceChart.destroy();
        priceChart = null;
    }
    if (volumeChart) {
        volumeChart.destroy();
        volumeChart = null;
    }
    
    // Reset statistics
    document.getElementById('currentPrice').textContent = '-';
    document.getElementById('ma7').textContent = '-';
    document.getElementById('ma20').textContent = '-';
    document.getElementById('priceChange').textContent = '-';
    document.getElementById('minPrice').textContent = '-';
    document.getElementById('maxPrice').textContent = '-';
    
    // Reset signal
    signalBox.innerHTML = `
        <div class="signal-placeholder">
            <p>Run analysis to see trading signal</p>
        </div>
    `;
    
    // Clear canvas elements
    document.getElementById('priceChart').getContext('2d').clearRect(0, 0, 1000, 350);
    document.getElementById('volumeChart').getContext('2d').clearRect(0, 0, 1000, 350);
    
    // Reset data
    stockData = { prices: [], volumes: [], dates: [], ma7: [], ma20: [] };
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('Stock Price Trend Analyzer loaded successfully');
    
    // Set keyboard shortcut for quick analysis
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            handleAnalyze();
        }
    });
});
