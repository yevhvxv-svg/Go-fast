package market

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"
)

const baseURL = "https://api.binance.com"

// Kline represents one OHLCV candlestick.
type Kline struct {
	OpenTime time.Time
	Open     float64
	High     float64
	Low      float64
	Close    float64
	Volume   float64
}

// Client fetches market data from Binance's public REST API.
type Client struct {
	http *http.Client
}

func New() *Client {
	return &Client{http: &http.Client{Timeout: 10 * time.Second}}
}

// GetKlines returns up to `limit` historical candlesticks.
func (c *Client) GetKlines(symbol, interval string, limit int) ([]Kline, error) {
	url := fmt.Sprintf("%s/api/v3/klines?symbol=%s&interval=%s&limit=%d",
		baseURL, symbol, interval, limit)

	resp, err := c.http.Get(url)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("binance returned %d", resp.StatusCode)
	}

	var raw [][]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, fmt.Errorf("decode failed: %w", err)
	}

	klines := make([]Kline, 0, len(raw))
	for _, r := range raw {
		open, _ := strconv.ParseFloat(r[1].(string), 64)
		high, _ := strconv.ParseFloat(r[2].(string), 64)
		low, _ := strconv.ParseFloat(r[3].(string), 64)
		close_, _ := strconv.ParseFloat(r[4].(string), 64)
		volume, _ := strconv.ParseFloat(r[5].(string), 64)
		klines = append(klines, Kline{
			OpenTime: time.UnixMilli(int64(r[0].(float64))),
			Open:     open,
			High:     high,
			Low:      low,
			Close:    close_,
			Volume:   volume,
		})
	}
	return klines, nil
}

// GetPrice returns the latest price for a symbol.
func (c *Client) GetPrice(symbol string) (float64, error) {
	url := fmt.Sprintf("%s/api/v3/ticker/price?symbol=%s", baseURL, symbol)

	resp, err := c.http.Get(url)
	if err != nil {
		return 0, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	var result struct {
		Price string `json:"price"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return 0, fmt.Errorf("decode failed: %w", err)
	}

	price, err := strconv.ParseFloat(result.Price, 64)
	if err != nil {
		return 0, fmt.Errorf("parse price: %w", err)
	}
	return price, nil
}
