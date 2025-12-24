import { useState, useCallback, useRef } from 'react';

export const useCompetition = (socket, currentRoomRef, roomModeRef, showToast) => {
    const [competitionStarted, setCompetitionStarted] = useState(false);
    const [competitionFinished, setCompetitionFinished] = useState(false);
    const [competitionText, setCompetitionText] = useState(null);
    const [preCountdown, setPreCountdown] = useState(null);
    const [showCompetitionStarting, setShowCompetitionStarting] = useState(false);
    const [timerRunning, setTimerRunning] = useState(false);
    const [startTime, setStartTime] = useState(null);
    const [userInput, setUserInput] = useState('');

    // Refs for timer cleanup
    const countdownTimeoutRef = useRef(null);
    const countdownIntervalRef = useRef(null);

    const clearTimers = useCallback(() => {
        if (countdownTimeoutRef.current) clearTimeout(countdownTimeoutRef.current);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        countdownTimeoutRef.current = null;
        countdownIntervalRef.current = null;
    }, []);

    const startCompetitionSequence = useCallback((data) => {
        console.log('useCompetition: startCompetitionSequence', data, currentRoomRef.current, roomModeRef.current);
        if (!currentRoomRef.current || !roomModeRef.current) {
            console.error('useCompetition: Aborting start - missing refs');
            return;
        }
        if (data.roomId && data.roomId !== currentRoomRef.current) {
            console.error('useCompetition: Aborting start - room mismatch');
            return;
        }

        clearTimers();
        setCompetitionStarted(false);
        setCompetitionFinished(false);
        setCompetitionText(data.text);
        setShowCompetitionStarting(true);
        setPreCountdown(null);
        setUserInput('');
        setTimerRunning(false);
        setStartTime(null);

        countdownTimeoutRef.current = setTimeout(() => {
            setShowCompetitionStarting(false);
            let count = 3;
            setPreCountdown(count);

            countdownIntervalRef.current = setInterval(() => {
                count -= 1;
                if (count > 0) {
                    setPreCountdown(count);
                } else if (count === 0) {
                    setPreCountdown('GO!');
                } else {
                    clearInterval(countdownIntervalRef.current);
                    setPreCountdown(null);
                    setCompetitionStarted(true);
                    setStartTime(performance.now());
                    setTimerRunning(true);
                }
            }, 1000);
        }, 2000);
    }, [clearTimers, currentRoomRef, roomModeRef]);

    const resetCompetition = useCallback(() => {
        clearTimers();
        setCompetitionStarted(false);
        setCompetitionFinished(false);
        setCompetitionText(null);
        setPreCountdown(null);
        setShowCompetitionStarting(false);
        setTimerRunning(false);
        setStartTime(null);
        setUserInput('');
    }, [clearTimers]);

    return {
        competitionStarted,
        setCompetitionStarted,
        competitionFinished,
        setCompetitionFinished,
        competitionText,
        setCompetitionText,
        preCountdown,
        showCompetitionStarting,
        userInput,
        setUserInput,
        timerRunning,
        setTimerRunning,
        startTime,
        setStartTime,
        startCompetitionSequence,
        resetCompetition
    };
};
