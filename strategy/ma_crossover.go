package strategy

// Signal is a trading action recommendation.
type Signal int

const (
	Hold Signal = iota
	Buy
	Sell
)

func (s Signal) String() string {
	switch s {
	case Buy:
		return "BUY"
	case Sell:
		return "SELL"
	default:
		return "HOLD"
	}
}

// MACrossover emits Buy/Sell when the fast SMA crosses the slow SMA.
type MACrossover struct {
	fastPeriod int
	slowPeriod int
	prices     []float64
	prevFast   float64
	prevSlow   float64
}

func NewMACrossover(fastPeriod, slowPeriod int) *MACrossover {
	return &MACrossover{
		fastPeriod: fastPeriod,
		slowPeriod: slowPeriod,
	}
}

// AddPrice feeds a new close price and returns a trading signal.
func (m *MACrossover) AddPrice(price float64) Signal {
	m.prices = append(m.prices, price)
	// Keep only the minimum history needed
	if cap := m.slowPeriod + 1; len(m.prices) > cap {
		m.prices = m.prices[len(m.prices)-cap:]
	}

	if len(m.prices) < m.slowPeriod {
		return Hold
	}

	fastMA := sma(m.prices[len(m.prices)-m.fastPeriod:])
	slowMA := sma(m.prices[len(m.prices)-m.slowPeriod:])

	signal := Hold
	if m.prevFast != 0 && m.prevSlow != 0 {
		if m.prevFast <= m.prevSlow && fastMA > slowMA {
			signal = Buy
		} else if m.prevFast >= m.prevSlow && fastMA < slowMA {
			signal = Sell
		}
	}

	m.prevFast = fastMA
	m.prevSlow = slowMA
	return signal
}

// FastMA returns the current fast SMA (0 if not enough data).
func (m *MACrossover) FastMA() float64 {
	if len(m.prices) < m.fastPeriod {
		return 0
	}
	return sma(m.prices[len(m.prices)-m.fastPeriod:])
}

// SlowMA returns the current slow SMA (0 if not enough data).
func (m *MACrossover) SlowMA() float64 {
	if len(m.prices) < m.slowPeriod {
		return 0
	}
	return sma(m.prices[len(m.prices)-m.slowPeriod:])
}

func sma(prices []float64) float64 {
	if len(prices) == 0 {
		return 0
	}
	var sum float64
	for _, p := range prices {
		sum += p
	}
	return sum / float64(len(prices))
}
