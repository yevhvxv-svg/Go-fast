package main

import (
	"flag"
	"log"
	"os"
	"os/signal"
	"syscall"

	"github.com/yevhvxv-svg/go-fast/config"
	"github.com/yevhvxv-svg/go-fast/market"
	"github.com/yevhvxv-svg/go-fast/trader"
)

func main() {
	symbol := flag.String("symbol", "BTCUSDT", "Trading pair (e.g. BTCUSDT, ETHUSDT)")
	capital := flag.Float64("capital", 10000.0, "Starting paper-trade capital in quote currency")
	fast := flag.Int("fast", 9, "Fast SMA period")
	slow := flag.Int("slow", 21, "Slow SMA period")
	interval := flag.String("interval", "1m", "Kline interval: 1m 3m 5m 15m 30m 1h 4h 1d")
	backtest := flag.Bool("backtest", false, "Run backtest on historical data instead of live trading")
	btCandles := flag.Int("candles", 500, "Number of historical candles to use for backtest")
	flag.Parse()

	if *fast >= *slow {
		log.Fatal("fast period must be less than slow period")
	}

	cfg := &config.Config{
		Symbol:         *symbol,
		InitialCapital: *capital,
		FastMAPeriod:   *fast,
		SlowMAPeriod:   *slow,
		Interval:       *interval,
	}

	if *backtest {
		runBacktest(cfg, *btCandles)
		return
	}

	runLive(cfg)
}

func runBacktest(cfg *config.Config, candles int) {
	log.Printf("Fetching %d candles for backtest...", candles)
	client := market.New()
	klines, err := client.GetKlines(cfg.Symbol, cfg.Interval, candles)
	if err != nil {
		log.Fatalf("Failed to fetch klines: %v", err)
	}
	trader.Backtest(cfg, klines)
}

func runLive(cfg *config.Config) {
	log.Printf("Go-Fast Trading Bot  |  symbol=%s  capital=$%.2f  fast=%d  slow=%d  interval=%s",
		cfg.Symbol, cfg.InitialCapital, cfg.FastMAPeriod, cfg.SlowMAPeriod, cfg.Interval)
	log.Println("Mode: PAPER TRADING (no real money)")

	bot := trader.New(cfg)

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)

	errCh := make(chan error, 1)
	go func() { errCh <- bot.Run() }()

	select {
	case <-quit:
		log.Println("Interrupt received, shutting down...")
	case err := <-errCh:
		if err != nil {
			log.Printf("Bot error: %v", err)
		}
	}

	bot.Stop()
	bot.PrintSummary()
}
