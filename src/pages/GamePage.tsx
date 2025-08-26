// Updated BTC GamePage with epilot-style color palette
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { CRYPTO_GURU_SERVICE_BASE_URL } from '../utils/apiCOnstants';
import { BTCPrice, Player, GuessType } from '../utils/interfaces';

export default function GamePage() {
  const [playerId, setPlayerId] = useState<string>('');
  const [player, setPlayer] = useState<Player | null>(null);
  const [btcPrice, setBtcPrice] = useState<BTCPrice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>('');
  const [gameStarted, setGameStarted] = useState(false);

  useEffect(() => {
    const savedPlayerId = localStorage.getItem('crypto-guru-player-id');
    if (savedPlayerId) {
      setPlayerId(savedPlayerId);
      setGameStarted(true);
    }
  }, []);

  const fetchBTCPrice = useCallback(async () => {
    try {
      const response = await axios.get(`${CRYPTO_GURU_SERVICE_BASE_URL}/btc/price`);
      setBtcPrice(response.data);
    } catch (err) {
      setError('Failed to load BTC price');
    }
  }, []);

  const fetchPlayer = useCallback(async () => {
    if (!playerId) return;
    try {
      const response = await axios.get(`${CRYPTO_GURU_SERVICE_BASE_URL}/players/${playerId}`);
      setPlayer(response.data);
    } catch (err) {
      setError('Failed to load player status');
    }
  }, [playerId]);

  const createPlayer = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${CRYPTO_GURU_SERVICE_BASE_URL}/players`);
      setPlayerId(response.data.player.playerId);
      localStorage.setItem('crypto-guru-player-id', response.data.playerId);
      setGameStarted(true);
    } catch {
      setError('Failed to create player. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitGuess = async (direction: GuessType) => {
    if (!playerId || !btcPrice) return;
    setLoading(true);
    setError('');
    try {
      await axios.post(`${CRYPTO_GURU_SERVICE_BASE_URL}/players/${playerId}/guess`, {
        direction,
        currentPrice: btcPrice.price
      });
      await fetchPlayer();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to submit guess');
    } finally {
      setLoading(false);
    }
  };

  const resolveGuess = async () => {
    if (!player?.pendingGuess) return;
    setLoading(true);
    setError('');
    try {
      await axios.post(`${CRYPTO_GURU_SERVICE_BASE_URL}/guesses/${player.pendingGuess.guessId}/resolve`);
      await fetchPlayer();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to resolve guess');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!gameStarted) return;

    const interval = setInterval(() => {
      fetchBTCPrice();
      if(playerId) {
        fetchPlayer();
      }
    }, 30000);

    fetchBTCPrice();
    fetchPlayer();

    return () => clearInterval(interval);
  }, [gameStarted, fetchBTCPrice, fetchPlayer]);

  const resetGame = () => {
    localStorage.removeItem('crypto-guru-player-id');
    setPlayerId('');
    setPlayer(null);
    setBtcPrice(null);
    setGameStarted(false);
    setError('');
  };

  const palette = {
    background: '#F9FAFB',
    card: '#FFFFFF',
    text: '#1F2937',
    subtext: '#6B7280',
    border: '#E5E7EB',
    primary: '#2563EB',
    success: '#10B981',
    danger: '#EF4444',
    muted: '#E5E7EB'
  };

  if (!gameStarted) {
    return (
      <div style={{
        minHeight: '100vh',
        background: palette.background,
        color: palette.text,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '2rem', color: palette.primary }}>
            Crypto Guesser
          </h1>
          <p style={{ color: palette.subtext, marginBottom: '2rem' }}>
            Guess if Bitcoin's price will go UP or DOWN in the next minute.
          </p>
          <button
            onClick={createPlayer}
            disabled={loading}
            style={{
              background: loading ? palette.muted : palette.primary,
              color: 'white',
              padding: '1rem 2rem',
              borderRadius: '0.5rem',
              fontSize: '1.25rem',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              border: 'none'
            }}
          >
            {loading ? 'Starting Game...' : 'Start Playing'}
          </button>
          {error && <p style={{ color: palette.danger }}>{error?.message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: palette.background, color: palette.text, padding: '1rem' }}>
      <div style={{ maxWidth: '32rem', margin: '0 auto' }}>

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: palette.primary }}>Crypto Guesser</h1>
          <button
            onClick={resetGame}
            style={{
              color: palette.subtext,
              textDecoration: 'underline',
              fontSize: '0.875rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Reset Game
          </button>
        </div>

        <div style={{
          background: palette.card,
          borderRadius: '0.5rem',
          padding: '1.5rem',
          marginBottom: '1.5rem',
          border: `1px solid ${palette.border}`
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'center' }}>
            <div>
              <h2 style={{ fontSize: '1.125rem', color: palette.subtext }}>Your Score</h2>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', color: palette.success }}>
                {player?.player.score || 0}
              </p>
            </div>
            <div>
              <h2 style={{ fontSize: '1.125rem', color: palette.subtext }}>BTC Price</h2>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', color: palette.primary }}>
                ${btcPrice?.price?.toLocaleString()}
              </p>
              {btcPrice?.ageSeconds !== undefined && (
                <p style={{ fontSize: '0.75rem', color: palette.subtext }}>
                  Updated {btcPrice.ageSeconds}s ago {btcPrice.isStale && ' (stale)'}
                </p>
              )}
            </div>
          </div>
        </div>

        <div style={{
          background: palette.card,
          borderRadius: '0.5rem',
          padding: '1.5rem',
          border: `1px solid ${palette.border}`
        }}>
          {player?.pendingGuess ? (
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>Guess Pending and will resolve in 60seconds</h3>
              <div style={{
                background: palette.background,
                borderRadius: '0.5rem',
                padding: '1rem',
                marginBottom: '1rem',
                border: `1px solid ${palette.border}`
              }}>
                <p>You guessed: <span style={{ fontWeight: 'bold', color: palette.primary }}>{player.pendingGuess.direction.toUpperCase()}</span></p>
                <p style={{ fontSize: '0.875rem', color: palette.subtext }}>From ${player.pendingGuess.priceAtGuess.toLocaleString()}</p>
                <p style={{ fontSize: '0.875rem', color: palette.subtext }}>{new Date(player.pendingGuess.guessTimestamp).toLocaleTimeString()}</p>
              </div>

              {/* {player.timeRemainingSeconds && player.timeRemainingSeconds > 0 ? (
                <p style={{ color: palette.subtext }}>Time remaining: {player.timeRemainingSeconds}s</p>
              ) : (
                <div>
                  <p style={{ color: palette.success }}>Ready to resolve!</p>
                  <button
                    onClick={resolveGuess}
                    disabled={loading}
                    style={{
                      background: loading ? palette.muted : palette.success,
                      color: 'white',
                      padding: '0.75rem 1.5rem',
                      borderRadius: '0.5rem',
                      fontWeight: '600',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      border: 'none'
                    }}
                  >
                    {loading ? 'Resolving...' : 'Resolve Guess'}
                  </button>
                </div>
              )} */}
            </div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Make Your Prediction</h3>
              <p style={{ color: palette.subtext, marginBottom: '1.5rem' }}>
                Will Bitcoin's price be higher or lower in 60+ seconds?
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  onClick={() => submitGuess('UP')}
                  disabled={loading || !btcPrice || (!!player?.timeRemainingSeconds && player.timeRemainingSeconds > 0)}
                  style={{
                    background: loading || !btcPrice ? palette.muted : palette.success,
                    color: 'white',
                    padding: '1rem 2rem',
                    borderRadius: '0.5rem',
                    fontSize: '1.25rem',
                    fontWeight: '600',
                    cursor: loading || !btcPrice ? 'not-allowed' : 'pointer',
                    border: 'none'
                  }}
                >
                  UP
                </button>
                <button
                  onClick={() => submitGuess('DOWN')}
                  disabled={loading || !btcPrice || (!!player?.timeRemainingSeconds && player.timeRemainingSeconds > 0)}
                  style={{
                    background: loading || !btcPrice ? palette.muted : palette.danger,
                    color: 'white',
                    padding: '1rem 2rem',
                    borderRadius: '0.5rem',
                    fontSize: '1.25rem',
                    fontWeight: '600',
                    cursor: loading || !btcPrice ? 'not-allowed' : 'pointer',
                    border: 'none'
                  }}
                >
                  DOWN
                </button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div style={{
            background: palette.danger,
            border: `1px solid ${palette.danger}`,
            borderRadius: '0.5rem',
            padding: '1rem',
            marginTop: '1rem'
          }}>
            <p style={{ color: 'white' }}>{error}</p>
            <button
              onClick={() => setError('')}
              style={{
                color: '#FCD34D',
                textDecoration: 'underline',
                fontSize: '0.875rem',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Dismiss
            </button>
          </div>
        )}

        <div style={{ color: palette.text, fontSize: '0.875rem', marginTop: '2rem' }}>
          <h4>How to Play:</h4>
          <ul>
            <li>• Predict if BTC price will go UP or DOWN</li>
            <li>• Wait at least 60 seconds for resolution</li>
            <li>• Correct guesses: +1 point</li>
            <li>• Incorrect guesses: -1 point</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
