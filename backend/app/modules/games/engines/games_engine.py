"""
Server-authoritative game engine module.

SECURITY & FAIRNESS GUARANTEES:
- Every outcome is computed strictly on the server using Python's `secrets` CSPRNG.
- Outcomes NEVER inspect user identity, balance, deposits, prior wins, or prior losses.
- Every play produces a SHA-256 commitment hash and random nonce stored in `rng_audit_logs`.
"""
from collections import Counter
import hashlib
import json
import secrets
from typing import Any, Dict, List, Tuple


def _rand_float() -> float:
    """Cryptographically secure uniform float in [0.0, 1.0)."""
    return secrets.randbelow(10_000_000) / 10_000_000.0


def _fairness_proof(game_slug: str, result_payload: dict) -> Tuple[str, str]:
    nonce = secrets.token_hex(16)
    canonical = json.dumps({"game": game_slug, "nonce": nonce, "result": result_payload}, sort_keys=True)
    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    return digest, nonce


# ---------------------------------------------------------------------------
# 1. SLOT MACHINE (3-Reel Royal Gold Slots)
# ---------------------------------------------------------------------------
SLOT_SYMBOLS = [
    ("crown", 25.0, 5),
    ("diamond", 12.0, 8),
    ("seven", 8.0, 12),
    ("bar", 5.0, 18),
    ("bell", 3.5, 22),
    ("cherry", 2.0, 35),
]


def _pick_slot_symbol() -> str:
    pool: List[str] = []
    for sym, _mult, weight in SLOT_SYMBOLS:
        pool.extend([sym] * weight)
    return pool[secrets.randbelow(len(pool))]


def play_slots(stake: int, _client_input: Dict[str, Any], _config: Dict[str, Any]) -> Dict[str, Any]:
    reels = [_pick_slot_symbol(), _pick_slot_symbol(), _pick_slot_symbol()]
    counts = Counter(reels)
    mult_map = {s: m for s, m, _ in SLOT_SYMBOLS}

    multiplier = 0.0
    winning_line = "No Match"
    if len(counts) == 1:
        sym = reels[0]
        multiplier = mult_map[sym]
        winning_line = f"Triple {sym.title()}!"
    elif 2 in counts.values():
        pair_sym = [s for s, c in counts.items() if c == 2][0]
        if pair_sym in ("crown", "diamond", "seven"):
            multiplier = 1.8
            winning_line = f"Royal Pair ({pair_sym.title()})"
        elif pair_sym in ("bar", "bell"):
            multiplier = 1.2
            winning_line = f"Double {pair_sym.title()}"
        else:
            multiplier = 1.0
            winning_line = "Pair of Cherries (Push)"

    payout = int(round(stake * multiplier))
    if payout > stake:
        outcome = "win"
    elif payout == stake and stake > 0:
        outcome = "push"
    else:
        outcome = "loss"

    payload = {"reels": reels, "winning_line": winning_line, "multiplier": multiplier}
    digest, nonce = _fairness_proof("slots", payload)
    return {
        "outcome": outcome,
        "multiplier": multiplier,
        "payout_coins": payout,
        "result_payload": payload,
        "fairness_hash": digest,
        "verification_nonce": nonce,
    }


# ---------------------------------------------------------------------------
# 2. ROULETTE (European Single Zero 0-36)
# ---------------------------------------------------------------------------
RED_NUMBERS = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}


def play_roulette(stake: int, client_input: Dict[str, Any], _config: Dict[str, Any]) -> Dict[str, Any]:
    bet_type = str(client_input.get("bet_type", "red")).lower()
    bet_value = client_input.get("bet_value")

    if bet_type not in ("red", "black", "even", "odd", "low", "high", "dozen", "number"):
        raise ValueError("Invalid roulette bet_type.")

    if bet_type == "number":
        num = int(bet_value)
        if num < 0 or num > 36:
            raise ValueError("Roulette number must be between 0 and 36.")
    elif bet_type == "dozen":
        dozen = int(bet_value)
        if dozen not in (1, 2, 3):
            raise ValueError("Dozen must be 1, 2, or 3.")

    winning_number = secrets.randbelow(37)
    color = "green" if winning_number == 0 else ("red" if winning_number in RED_NUMBERS else "black")

    multiplier = 0.0
    if bet_type == "red" and color == "red":
        multiplier = 2.0
    elif bet_type == "black" and color == "black":
        multiplier = 2.0
    elif bet_type == "even" and winning_number != 0 and winning_number % 2 == 0:
        multiplier = 2.0
    elif bet_type == "odd" and winning_number % 2 == 1:
        multiplier = 2.0
    elif bet_type == "low" and 1 <= winning_number <= 18:
        multiplier = 2.0
    elif bet_type == "high" and 19 <= winning_number <= 36:
        multiplier = 2.0
    elif bet_type == "dozen":
        d = int(bet_value)
        if d == 1 and 1 <= winning_number <= 12:
            multiplier = 3.0
        elif d == 2 and 13 <= winning_number <= 24:
            multiplier = 3.0
        elif d == 3 and 25 <= winning_number <= 36:
            multiplier = 3.0
    elif bet_type == "number" and winning_number == int(bet_value):
        multiplier = 36.0

    payout = int(round(stake * multiplier))
    outcome = "win" if payout > stake else "loss"
    payload = {
        "winning_number": winning_number,
        "color": color,
        "bet_type": bet_type,
        "bet_value": bet_value,
    }
    digest, nonce = _fairness_proof("roulette", payload)
    return {
        "outcome": outcome,
        "multiplier": multiplier,
        "payout_coins": payout,
        "result_payload": payload,
        "fairness_hash": digest,
        "verification_nonce": nonce,
    }


# ---------------------------------------------------------------------------
# Card Deck Helper (CSPRNG Fisher-Yates shuffle)
# ---------------------------------------------------------------------------
SUITS = ["♠", "♥", "♦", "♣"]
RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"]
RANK_VALS = {r: i + 2 for i, r in enumerate(RANKS)}


def _shuffled_deck() -> List[Dict[str, str]]:
    deck = [{"rank": r, "suit": s} for s in SUITS for r in RANKS]
    for i in range(len(deck) - 1, 0, -1):
        j = secrets.randbelow(i + 1)
        deck[i], deck[j] = deck[j], deck[i]
    return deck


def _bj_value(hand: List[Dict[str, str]]) -> int:
    total = 0
    aces = 0
    for c in hand:
        r = c["rank"]
        if r == "A":
            aces += 1
            total += 11
        elif r in ("K", "Q", "J"):
            total += 10
        else:
            total += int(r)
    while total > 21 and aces > 0:
        total -= 10
        aces -= 1
    return total


# ---------------------------------------------------------------------------
# 3. BLACKJACK (Instant Single-Round Server Simulation with Hit Strategy)
# ---------------------------------------------------------------------------
def play_blackjack(stake: int, client_input: Dict[str, Any], _config: Dict[str, Any]) -> Dict[str, Any]:
    stand_at = int(client_input.get("stand_at", 17))
    stand_at = max(12, min(20, stand_at))

    deck = _shuffled_deck()
    player = [deck.pop(), deck.pop()]
    dealer = [deck.pop(), deck.pop()]

    player_bj = _bj_value(player) == 21
    dealer_bj = _bj_value(dealer) == 21

    while not player_bj and _bj_value(player) < stand_at:
        player.append(deck.pop())

    p_val = _bj_value(player)
    if p_val <= 21 and not player_bj:
        while _bj_value(dealer) < 17:
            dealer.append(deck.pop())
    d_val = _bj_value(dealer)

    if player_bj and not dealer_bj:
        outcome, multiplier, summary = "win", 2.5, "Natural Blackjack!"
    elif dealer_bj and not player_bj:
        outcome, multiplier, summary = "loss", 0.0, "Dealer Blackjack"
    elif p_val > 21:
        outcome, multiplier, summary = "loss", 0.0, "Player Bust"
    elif d_val > 21:
        outcome, multiplier, summary = "win", 2.0, "Dealer Bust — You Win!"
    elif p_val > d_val:
        outcome, multiplier, summary = "win", 2.0, f"You Win ({p_val} vs {d_val})"
    elif p_val < d_val:
        outcome, multiplier, summary = "loss", 0.0, f"Dealer Wins ({d_val} vs {p_val})"
    else:
        outcome, multiplier, summary = "push", 1.0, f"Push ({p_val} vs {d_val})"

    payout = int(round(stake * multiplier))
    payload = {
        "player_hand": player,
        "dealer_hand": dealer,
        "player_total": p_val,
        "dealer_total": d_val,
        "stand_at": stand_at,
        "summary": summary,
    }
    digest, nonce = _fairness_proof("blackjack", payload)
    return {
        "outcome": outcome,
        "multiplier": multiplier,
        "payout_coins": payout,
        "result_payload": payload,
        "fairness_hash": digest,
        "verification_nonce": nonce,
    }


# ---------------------------------------------------------------------------
# 4. POKER (5-Card Draw Video Poker — Jacks or Better)
# ---------------------------------------------------------------------------
def _evaluate_poker_hand(hand: List[Dict[str, str]]) -> Tuple[str, float]:
    vals = sorted([RANK_VALS[c["rank"]] for c in hand])
    suits = [c["suit"] for c in hand]
    counts = Counter(vals)
    freq = sorted(counts.values(), reverse=True)
    is_flush = len(set(suits)) == 1
    is_straight = vals == list(range(vals[0], vals[0] + 5)) or vals == [2, 3, 4, 5, 14]

    if is_flush and vals == [10, 11, 12, 13, 14]:
        return "Royal Flush", 50.0
    if is_flush and is_straight:
        return "Straight Flush", 25.0
    if freq == [4, 1]:
        return "Four of a Kind", 15.0
    if freq == [3, 2]:
        return "Full House", 8.0
    if is_flush:
        return "Flush", 6.0
    if is_straight:
        return "Straight", 4.0
    if freq == [3, 1, 1]:
        return "Three of a Kind", 3.0
    if freq == [2, 2, 1]:
        return "Two Pair", 2.0
    if freq == [2, 1, 1, 1]:
        pair_rank = [r for r, c in counts.items() if c == 2][0]
        if pair_rank >= 11:
            return "Jacks or Better", 1.5
    return "High Card (No Payout)", 0.0


def play_poker(stake: int, _client_input: Dict[str, Any], _config: Dict[str, Any]) -> Dict[str, Any]:
    deck = _shuffled_deck()
    hand = [deck.pop() for _ in range(5)]
    hand_name, multiplier = _evaluate_poker_hand(hand)
    payout = int(round(stake * multiplier))
    outcome = "win" if payout > stake else ("push" if payout == stake and stake > 0 else "loss")

    payload = {"hand": hand, "hand_rank": hand_name, "multiplier": multiplier}
    digest, nonce = _fairness_proof("poker", payload)
    return {
        "outcome": outcome,
        "multiplier": multiplier,
        "payout_coins": payout,
        "result_payload": payload,
        "fairness_hash": digest,
        "verification_nonce": nonce,
    }


# ---------------------------------------------------------------------------
# 5. DICE (0.00 - 99.99 Roll Under / Over)
# ---------------------------------------------------------------------------
def play_dice(stake: int, client_input: Dict[str, Any], _config: Dict[str, Any]) -> Dict[str, Any]:
    direction = str(client_input.get("direction", "under")).lower()
    target = float(client_input.get("target", 50.0))
    if direction not in ("under", "over"):
        raise ValueError("Direction must be 'under' or 'over'.")
    if target < 5.0 or target > 95.0:
        raise ValueError("Target must be between 5 and 95.")

    roll = round(_rand_float() * 100.0, 2)
    win_chance = target if direction == "under" else (100.0 - target)
    house_rtp = 0.98  # Disclosed 2% house edge
    multiplier = round((100.0 / win_chance) * house_rtp, 4)

    won = (roll < target) if direction == "under" else (roll > target)
    payout = int(round(stake * multiplier)) if won else 0
    outcome = "win" if won else "loss"

    payload = {
        "roll": roll,
        "target": target,
        "direction": direction,
        "win_chance_percent": round(win_chance, 2),
        "multiplier": multiplier,
    }
    digest, nonce = _fairness_proof("dice", payload)
    return {
        "outcome": outcome,
        "multiplier": multiplier if won else 0.0,
        "payout_coins": payout,
        "result_payload": payload,
        "fairness_hash": digest,
        "verification_nonce": nonce,
    }


# ---------------------------------------------------------------------------
# 6. CRASH SIMULATION (Server-Determined Crash Multiplier)
# ---------------------------------------------------------------------------
def play_crash(stake: int, client_input: Dict[str, Any], _config: Dict[str, Any]) -> Dict[str, Any]:
    target_multiplier = float(client_input.get("target_multiplier", 2.0))
    if target_multiplier < 1.1 or target_multiplier > 50.0:
        raise ValueError("Target multiplier must be between 1.10x and 50.00x.")

    r = _rand_float()
    # Heavy-tailed crash distribution with 4% house edge (96% RTP)
    if r < 0.04:
        crash_point = 1.00
    else:
        crash_point = min(100.0, max(1.01, round(0.96 / (1.0 - r), 2)))

    won = crash_point >= target_multiplier
    multiplier = round(target_multiplier, 2) if won else 0.0
    payout = int(round(stake * multiplier)) if won else 0
    outcome = "win" if won else "loss"

    payload = {
        "crash_point": crash_point,
        "target_multiplier": round(target_multiplier, 2),
        "cashed_out": won,
    }
    digest, nonce = _fairness_proof("crash", payload)
    return {
        "outcome": outcome,
        "multiplier": multiplier,
        "payout_coins": payout,
        "result_payload": payload,
        "fairness_hash": digest,
        "verification_nonce": nonce,
    }


GAME_ENGINES = {
    "slots": play_slots,
    "roulette": play_roulette,
    "blackjack": play_blackjack,
    "poker": play_poker,
    "dice": play_dice,
    "crash": play_crash,
}
