package config

// Config holds all bot parameters.
type Config struct {
	Symbol         string
	InitialCapital float64
	FastMAPeriod   int
	SlowMAPeriod   int
	Interval       string // Binance kline interval: 1m, 5m, 15m, 1h, 4h, 1d
}
