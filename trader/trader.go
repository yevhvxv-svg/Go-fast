package trader

import (
	"fmt"
	"log"
	"sync"
	"time"

	"github.com/yevhvxv-svg/go-fast/config"
	"github.com/yevhvxv-svg/go-fast/market"
	"github.com/yevhvxv-svg/go-fast/portfolio"
	"github.com/yevhvxv-svg/go-fast/strategy"
)

// Bot is the live paper-trading engine.
type Bot struct {
	cfg       *config.Config
	client    *market.Client
	strat     *strategy.MACrossover
	port      *portfolio.Portfolio
	lastPrice float64
	mu        sync.Mutex
	stopCh    chan struct{}
}

func New(cfg *config.Config) *Bot {
	return &Bot{
		cfg:    cfg,
		client: market.New(),
		strat:  strategy.NewMACrossover(cfg.FastMAPeriod, cfg.SlowMAPeriod),
		port:   portfolio.New(cfg.InitialCapital),
		stopCh: make(chan struct{}),
	}
}

// Run warms up indicators then polls live prices until Stop is called.
func (b *Bot) Run() error {
	log.Println("Fetching historical data for warm-up...")
	klines, err := b.client.GetKlines(b.cfg.Symbol, b.cfg.Interval, b.cfg.SlowMAPeriod*3)
	if err != nil {
		return fmt.Errorf("warm-up fetch: %w", err)
	}
	// Feed all but the last (potentially incomplete) candle
	for _, k := range klines[:len(klines)-1] {
		b.strat.AddPrice(k.Close)
	}
	log.Printf("Warm-up complete (%d candles). Monitoring %s every %s...",
		len(klines)-1, b.cfg.Symbol, b.cfg.Interval)

	ticker := time.NewTicker(intervalDuration(b.cfg.Interval))
	defer ticker.Stop()

	// Run one tick immediately so we don't wait a full interval at start.
	if err := b.tick(); err != nil {
		log.Printf("tick error: %v", err)
	}

	for {
		select {
		case <-b.stopCh:
			return nil
		case <-ticker.C:
			if err := b.tick(); err != nil {
				log.Printf("tick error: %v", err)
			}
		}
	}
}

func (b *Bot) tick() error {
	price, err := b.client.GetPrice(b.cfg.Symbol)
	if err != nil {
		return err
	}

	b.mu.Lock()
	defer b.mu.Unlock()

	b.lastPrice = price
	sig := b.strat.AddPrice(price)

	log.Printf("[%s] %s  price=$%.4f  fast(%d)=$%.4f  slow(%d)=$%.4f  signal=%-4s  value=$%.2f",
		time.Now().Format("15:04:05"),
		b.cfg.Symbol,
		price,
		b.cfg.FastMAPeriod, b.strat.FastMA(),
		b.cfg.SlowMAPeriod, b.strat.SlowMA(),
		sig,
		b.port.TotalValue(price),
	)

	switch sig {
	case strategy.Buy:
		b.port.Buy(price)
		log.Printf(">>> BUY  executed at $%.4f  cash=$%.2f", price, b.port.Cash)
	case strategy.Sell:
		pnl := b.port.Sell(price)
		log.Printf(">>> SELL executed at $%.4f  P&L=$%.2f  cash=$%.2f", price, pnl, b.port.Cash)
	}
	return nil
}

// Stop signals the bot to exit its Run loop.
func (b *Bot) Stop() {
	close(b.stopCh)
}

// PrintSummary prints portfolio statistics to stdout.
func (b *Bot) PrintSummary() {
	b.mu.Lock()
	price := b.lastPrice
	b.mu.Unlock()
	b.port.PrintSummary(price)
}

// Backtest runs the MA-crossover strategy over the provided klines and prints results.
func Backtest(cfg *config.Config, klines []market.Kline) {
	strat := strategy.NewMACrossover(cfg.FastMAPeriod, cfg.SlowMAPeriod)
	port := portfolio.New(cfg.InitialCapital)

	fmt.Printf("\nBacktest: %s  capital=$%.2f  fast=%d  slow=%d  candles=%d\n\n",
		cfg.Symbol, cfg.InitialCapital, cfg.FastMAPeriod, cfg.SlowMAPeriod, len(klines))

	for _, k := range klines {
		sig := strat.AddPrice(k.Close)
		switch sig {
		case strategy.Buy:
			port.Buy(k.Close)
			fmt.Printf("[%s] BUY  @ $%.4f\n", k.OpenTime.Format("2006-01-02 15:04"), k.Close)
		case strategy.Sell:
			pnl := port.Sell(k.Close)
			fmt.Printf("[%s] SELL @ $%.4f  P&L=$%.2f\n",
				k.OpenTime.Format("2006-01-02 15:04"), k.Close, pnl)
		}
	}

	// Close any open position at last price
	if port.Position > 0 {
		last := klines[len(klines)-1].Close
		pnl := port.Sell(last)
		fmt.Printf("[final close]  SELL @ $%.4f  P&L=$%.2f\n", last, pnl)
	}

	port.PrintSummary(klines[len(klines)-1].Close)
}

func intervalDuration(interval string) time.Duration {
	switch interval {
	case "1m":
		return time.Minute
	case "3m":
		return 3 * time.Minute
	case "5m":
		return 5 * time.Minute
	case "15m":
		return 15 * time.Minute
	case "30m":
		return 30 * time.Minute
	case "1h":
		return time.Hour
	case "4h":
		return 4 * time.Hour
	case "1d":
		return 24 * time.Hour
	default:
		return time.Minute
	}
}
