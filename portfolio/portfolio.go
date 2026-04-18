package portfolio

import (
	"fmt"
	"time"
)

// Trade records one executed order.
type Trade struct {
	Time     time.Time
	Side     string // "BUY" or "SELL"
	Price    float64
	Quantity float64
	Value    float64
	PnL      float64 // realised P&L, set on SELL
}

// Portfolio tracks cash, position, and trade history for paper trading.
type Portfolio struct {
	InitialCapital float64
	Cash           float64
	Position       float64 // units held
	EntryPrice     float64
	Trades         []Trade
}

func New(initialCapital float64) *Portfolio {
	return &Portfolio{
		InitialCapital: initialCapital,
		Cash:           initialCapital,
	}
}

// Buy spends all available cash to open a long position.
func (p *Portfolio) Buy(price float64) {
	if p.Cash <= 0 || p.Position > 0 {
		return
	}
	qty := p.Cash / price
	value := qty * price
	p.Position = qty
	p.EntryPrice = price
	p.Cash -= value
	p.Trades = append(p.Trades, Trade{
		Time:     time.Now(),
		Side:     "BUY",
		Price:    price,
		Quantity: qty,
		Value:    value,
	})
}

// Sell closes the entire position and returns realised P&L.
func (p *Portfolio) Sell(price float64) float64 {
	if p.Position <= 0 {
		return 0
	}
	value := p.Position * price
	pnl := value - (p.Position * p.EntryPrice)
	p.Trades = append(p.Trades, Trade{
		Time:     time.Now(),
		Side:     "SELL",
		Price:    price,
		Quantity: p.Position,
		Value:    value,
		PnL:      pnl,
	})
	p.Cash += value
	p.Position = 0
	p.EntryPrice = 0
	return pnl
}

// TotalValue returns cash + mark-to-market value of open position.
func (p *Portfolio) TotalValue(currentPrice float64) float64 {
	return p.Cash + p.Position*currentPrice
}

// PnL returns unrealised + realised P&L vs initial capital.
func (p *Portfolio) PnL(currentPrice float64) float64 {
	return p.TotalValue(currentPrice) - p.InitialCapital
}

// PnLPct returns P&L as a percentage of initial capital.
func (p *Portfolio) PnLPct(currentPrice float64) float64 {
	return p.PnL(currentPrice) / p.InitialCapital * 100
}

// PrintSummary writes a formatted report to stdout.
func (p *Portfolio) PrintSummary(currentPrice float64) {
	fmt.Println("\n========== Portfolio Summary ==========")
	fmt.Printf("Initial Capital : $%.2f\n", p.InitialCapital)
	fmt.Printf("Current Value   : $%.2f\n", p.TotalValue(currentPrice))
	fmt.Printf("Cash            : $%.2f\n", p.Cash)
	if p.Position > 0 {
		fmt.Printf("Open Position   : %.8f @ $%.4f entry\n", p.Position, p.EntryPrice)
		fmt.Printf("Unrealised P&L  : $%.2f\n", (currentPrice-p.EntryPrice)*p.Position)
	}
	fmt.Printf("Total P&L       : $%.2f (%.2f%%)\n", p.PnL(currentPrice), p.PnLPct(currentPrice))
	fmt.Printf("Total Trades    : %d\n", len(p.Trades))

	if len(p.Trades) == 0 {
		return
	}
	fmt.Println("\n---------- Trade History ----------")
	for _, t := range p.Trades {
		ts := t.Time.Format("2006-01-02 15:04:05")
		if t.Side == "BUY" {
			fmt.Printf("[%s] BUY  %.8f @ $%.4f  (cost $%.2f)\n",
				ts, t.Quantity, t.Price, t.Value)
		} else {
			fmt.Printf("[%s] SELL %.8f @ $%.4f  (proceeds $%.2f | P&L $%.2f)\n",
				ts, t.Quantity, t.Price, t.Value, t.PnL)
		}
	}
	fmt.Println("===================================")
}
