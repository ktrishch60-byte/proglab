"use client";
import { select } from "@heroui/react";
import React, { JSX, useEffect, useMemo, useState } from "react";




type Symbol = "usd" | "btc" | "eth" | "usdt";

const SYMBOLS: { value: Symbol; label: string }[] = [
  { value: "usd", label: "USD" },
  { value: "btc", label: "BTC" },
  { value: "eth", label: "ETH" },
  { value: "usdt", label: "USDT" },
];

type Rates = {
  usd: number;
  btc: number;
  eth: number;
  usdt: number;
};

export default function Page(): JSX.Element {
  const [from, setFrom] = useState<Symbol>("usd");
  const [to, setTo] = useState<Symbol>("btc");
  const [amount, setAmount] = useState<string>("100");
  const [rates, setRates] = useState<Rates | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [feePercent, setFeePercent] = useState<number>(0.25); // 0.25% fee
  const [lastOrder, setLastOrder] = useState<null | {
    id: string;
    from: Symbol;
    to: Symbol;
    amountSent: number;
    amountReceived: number;
    fee: number;
    time: string;
  }>(null);

  // Fetch rates from CoinGecko (public, no API key)
  async function fetchRates() {
    setLoading(true);
    setError(null);
    try {
      // CoinGecko ids: bitcoin, ethereum, tether
      const res = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd"
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const newRates: Rates = {
        usd: 1,
        btc: json.bitcoin?.usd ? Number(json.bitcoin.usd) : NaN,
        eth: json.ethereum?.usd ? Number(json.ethereum.usd) : NaN,
        usdt: json.tether?.usd ? Number(json.tether.usd) : 1,
      };
      setRates(newRates);
    } catch (e) {
      setError("Не удалось загрузить курсы. Попробуйте обновить.");
      setRates(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRates();
    const id = setInterval(fetchRates, 60_000); // refresh every minute
    return () => clearInterval(id);
  }, []);

  const numericAmount = useMemo(() => {
    const v = parseFloat(amount.replace(",", "."));
    return Number.isFinite(v) && v > 0 ? v : 0;
  }, [amount]);

  function formatNumber(n: number, decimals = 6) {
    if (!Number.isFinite(n)) return "-";
    if (Math.abs(n) >= 1) return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return n.toLocaleString(undefined, { maximumFractionDigits: decimals });
  }

  // Convert: amount (from) -> USD -> to
  const conversion = useMemo(() => {
    if (!rates || numericAmount <= 0) return null;
    const priceFromUSD = rates[from]; // e.g., btc price in USD
    const priceToUSD = rates[to];
    if (!priceFromUSD || !priceToUSD) return null;
    // amount in USD:
    const usdValue = numericAmount * priceFromUSD;
    // raw to-amount:
    const rawToAmount = usdValue / priceToUSD;
    const fee = (feePercent / 100) * rawToAmount;
    const received = rawToAmount - fee;
    return {
      usdValue,
      rawToAmount,
      fee,
      received,
    };
  }, [rates, from, to, numericAmount, feePercent]);

  function swapDirection() {
    setFrom(to);
    setTo(from);
  }

  function placeOrder() {
    if (!conversion || numericAmount <= 0) return;
    // Simple mock order: create local record
    const order = {
      id: Math.random().toString(36).slice(2, 9),
      from,
      to,
      amountSent: numericAmount,
      amountReceived: conversion.received,
      fee: conversion.fee,
      time: new Date().toLocaleString(),
    };
    setLastOrder(order);
    // reset amount to received (simulate chaining)
    setAmount(formatNumber(order.amountReceived, 8));
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={{ margin: 0 }}>Криптообменник</h1>
        <p style={styles.subtitle}>Обмен между USD, BTC, ETH и USDT. Курс обновляется с CoinGecko.</p>

        <div style={styles.row}>
          <label style={styles.label}>От</label>
          <select
            value={from}
            onChange={(e) => setFrom(e.target.value as Symbol)}
            style={styles.select}
          >
            {SYMBOLS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={styles.input}
            placeholder="0.0"
            inputMode="decimal"
          />
        </div>

        <div style={{ textAlign: "center", margin: "8px 0" }}>
          <button onClick={swapDirection} style={styles.swapBtn}>
            ⇅ Поменять местами
          </button>
        </div>

        <div style={styles.row}>
          <label style={styles.label}>Кому</label>
          <select value={to} onChange={(e) => setTo(e.target.value as Symbol)} style={styles.select}>
            {SYMBOLS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <div style={{ ...styles.input, ...styles.readonly }}>
            {conversion ? formatNumber(conversion.received, to === "btc" || to === "eth" ? 8 : 6) : "-"}
            {" " + to.toUpperCase()}
          </div>
        </div>

        <div style={styles.meta}>
          <div>
            <strong>Комиссия:</strong> {feePercent}% (от получаемой суммы)
          </div>
          <div>
            <strong>Курс:</strong>{" "}
            {rates && conversion
              ? `1 ${from.toUpperCase()} = ${formatNumber(
                  rates[from] / rates[to],
                  8
                )} ${to.toUpperCase()}`
              : "-"}
          </div>
        </div>

        {error && <div style={styles.error}>{error}</div>}
        {loading && <div style={styles.info}>Загрузка курсов...</div>}

        <div style={styles.controls}>
          <button
            onClick={placeOrder}
            disabled={
              !conversion || numericAmount <= 0 || from === to || !rates || loading
            }
            style={{
              ...styles.primaryBtn,
              opacity:
                !conversion || numericAmount <= 0 || from === to || !rates || loading
                  ? 0.5
                  : 1,
            }}
          >
            Обменять
          </button>

          <button onClick={fetchRates} style={styles.ghostBtn}>
            Обновить курсы
          </button>
        </div>

        <div style={{ marginTop: 12 }}>
          <h4 style={{ margin: "6px 0" }}>Информация</h4>
          <div style={styles.small}>
            Отправляете: {numericAmount} {from.toUpperCase()}{" "}
            {conversion ? `≈ ${formatNumber(conversion.usdValue, 2)} USD` : ""}
          </div>
          <div style={styles.small}>
            Получаете (после комиссии):{" "}
            {conversion
              ? `${formatNumber(conversion.received, to === "btc" || to === "eth" ? 8 : 6)} ${to.toUpperCase()}`
              : "-"}
          </div>
          <div style={styles.small}>
            Комиссия: {conversion ? `${formatNumber(conversion.fee, 8)} ${to.toUpperCase()}` : "-"}
          </div>
        </div>

        {lastOrder && (
          <div style={styles.order}>
            <h4 style={{ margin: "6px 0" }}>Последний ордер</h4>
            <div>ID: {lastOrder.id}</div>
            <div>
              {lastOrder.amountSent} {lastOrder.from.toUpperCase()} →{" "}
              {formatNumber(lastOrder.amountReceived, 8)} {lastOrder.to.toUpperCase()}
            </div>
            <div>Комиссия: {formatNumber(lastOrder.fee, 8)} {lastOrder.to.toUpperCase()}</div>
            <div>Время: {lastOrder.time}</div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: { [k: string]: React.CSSProperties } = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#0f1724",
    color: "#e6eef8",
    padding: 20,
    boxSizing: "border-box",
  },
  card: {
    width: 720,
    maxWidth: "100%",
    background: "linear-gradient(180deg,#0b1220,#071022)",
    borderRadius: 12,
    padding: 20,
    boxShadow: "0 10px 30px rgba(2,6,23,0.6)",
    border: "1px solid rgba(255,255,255,0.04)",
  },
  subtitle: { marginTop: 6, marginBottom: 16, color: "#b8d0ea" },
  row: {
    display: "grid",
    gridTemplateColumns: "100px 1fr 160px",
    gap: 8,
    alignItems: "center",
    marginTop: 8,
  },
  label: { fontSize: 14, color: "#9fb6d8" },
  select: {
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.06)",
    background: "#071426",
    color: "inherit",
  },
  input: {
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.06)",
    background: "#071426",
    color: "inherit",
  },
  readonly: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    minHeight: 40,
  },
  swapBtn: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.06)",
    background: "#09283a",
    color: "inherit",
    cursor: "pointer",
  },
  meta: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: 12,
    padding: "10px 12px",
    borderRadius: 8,
    background: "rgba(255,255,255,0.02)",
    fontSize: 13,
    color: "#bcd5ec",
  },
  controls: {
    display: "flex",
    gap: 8,
    marginTop: 12,
  },
  primaryBtn: {
    padding: "10px 16px",
    borderRadius: 8,
    border: "none",
    background: "#1b7cff",
    color: "white",
    cursor: "pointer",
    flex: 1,
  },
  ghostBtn: {
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.06)",
    background: "transparent",
    color: "inherit",
    cursor: "pointer",
  },
  small: { color: "#a6c4e6", fontSize: 13, marginTop: 4 },
  error: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    background: "rgba(255,50,50,0.08)",
    color: "#ffb4b4",
  },
  info: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    background: "rgba(100,150,255,0.06)",
    color: "#bcd5ec",
  },
  order: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.03)",
  },
};