"use client";

import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PREDEFINED_NAMES = [
  "Sandeepa", "Sameera", "Yashodha", "Thaksha", "Sandamalee", 
  "Rasheed", "Udaya", "Shafras", "Mirdula", "Chathurangi", 
  "Aqeel", "Shakir", "Safna", "Kavindu", "Nilo", "Madawa", 
  "Kanishka", "Chami", "Anupama", "Janani", "Christina", 
  "Shavinda", "Dextor", "Pathum", "Venujan", "Sanjaya", 
  "Nash", "Aider", "Dilshan", "Thilak", "Nuwan"
];

type Player = {
  id: string;
  name: string;
  isReady: boolean;
  savedBy: string | null;
  reason: string | null;
};

type GameState = {
  status: "waiting" | "playing" | "finished";
  players: Player[];
};

let socket: Socket;

export default function Game() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [name, setName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [joined, setJoined] = useState(false);
  const [savedBy, setSavedBy] = useState("");
  const [reason, setReason] = useState("");
  const [joinError, setJoinError] = useState("");

  useEffect(() => {
    // Connect to socket
    socket = io();

    socket.on("gameState", (state: GameState) => {
      setGameState(state);
    });

    socket.on("joinSuccess", (joinedName: string) => {
      setName(joinedName);
      setJoined(true);
      setJoinError("");
      if (joinedName.toLowerCase() === "admin") {
        setIsAdmin(true);
      }
    });

    socket.on("joinError", (error: string) => {
      setJoinError(error);
    });

    // Auto-rejoin if session exists
    const savedName = sessionStorage.getItem("playerName");
    const savedSessionId = sessionStorage.getItem("sessionId");
    if (savedName && savedSessionId) {
      socket.emit("join", { name: savedName, sessionId: savedSessionId });
    }

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      let sessionId = sessionStorage.getItem("sessionId");
      if (!sessionId) {
        sessionId = Math.random().toString(36).substring(2, 15);
        sessionStorage.setItem("sessionId", sessionId);
      }
      sessionStorage.setItem("playerName", name);
      socket.emit("join", { name, sessionId });
    }
  };

  const handleStartGame = () => {
    socket.emit("startGame");
  };

  const handleSubmitChoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (savedBy && reason) {
      socket.emit("submitChoice", { savedBy, reason });
    }
  };

  const handleResetGame = () => {
    socket.emit("resetGame");
    setJoined(false);
    setName("");
    setIsAdmin(false);
  };

  if (!gameState) {
    return <div className="flex items-center justify-center min-h-screen bg-black text-orange-500">Loading...</div>;
  }

  if (!joined) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-orange-950/40 via-zinc-950 to-black p-4">
        <Card className="w-full max-w-md bg-zinc-900/80 border-orange-900/50 backdrop-blur-sm shadow-[0_0_30px_rgba(234,88,12,0.1)] text-zinc-100">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center text-orange-500">🔥 Save Friend</CardTitle>
            <CardDescription className="text-center text-zinc-400">
              In an office fire, who saves you first and why?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-zinc-300">Select your name</Label>
                <Select value={name} onValueChange={(val) => setName(val || "")}>
                  <SelectTrigger className="w-full bg-zinc-950 border-zinc-800 focus:ring-orange-500 text-zinc-100">
                    <SelectValue placeholder="Select your name" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-950 border-zinc-800 text-zinc-100 max-h-[300px]">
                    {PREDEFINED_NAMES.map((n) => (
                      <SelectItem key={n} value={n} className="focus:bg-orange-900 focus:text-orange-400 hover:bg-orange-900 hover:text-orange-400 data-[highlighted]:bg-orange-900 data-[highlighted]:text-orange-400">{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="mt-4">
                  <Label htmlFor="customName" className="text-xs text-zinc-400">Or enter a custom name:</Label>
                  <Input
                    id="customName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter custom name"
                    className="mt-1 bg-zinc-950 border-zinc-800 focus-visible:ring-orange-500 text-zinc-100"
                  />
                </div>
                {joinError && <p className="text-red-500 text-sm mt-1">{joinError}</p>}
              </div>
              <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-white" disabled={!name}>Join Game</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-orange-950/20 via-zinc-950 to-black p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-orange-500">Admin Dashboard</h1>
            <Button variant="outline" onClick={handleResetGame} className="border-orange-800 text-orange-500 hover:bg-orange-950/50 hover:text-orange-400">Reset Game</Button>
          </div>

          <Card className="bg-zinc-900/80 border-orange-900/50 backdrop-blur-sm text-zinc-100 shadow-[0_0_20px_rgba(234,88,12,0.05)]">
            <CardHeader>
              <CardTitle className="text-orange-400">Game Status: {gameState.status.toUpperCase()}</CardTitle>
              <CardDescription className="text-zinc-400">
                {gameState.status === "waiting" && "Waiting for players to join..."}
                {gameState.status === "playing" && "Players are making their choices..."}
                {gameState.status === "finished" && "All players have submitted!"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {gameState.status === "waiting" && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-zinc-200">Joined Players ({gameState.players.length})</h3>
                  <ul className="list-disc pl-5 space-y-1 text-zinc-300">
                    {gameState.players.map((p) => (
                      <li key={p.id}>{p.name}</li>
                    ))}
                  </ul>
                  {gameState.players.length > 0 && (
                    <Button onClick={handleStartGame} className="mt-4 bg-orange-600 hover:bg-orange-700 text-white">Start Game</Button>
                  )}
                </div>
              )}

              {gameState.status !== "waiting" && (
                <div className="space-y-6">
                  <h3 className="font-semibold text-xl text-zinc-200">Results</h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {gameState.players.map((p) => (
                      <Card key={p.id} className="bg-zinc-950/50 border-orange-900/30 text-zinc-100">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg text-orange-400">{p.name}</CardTitle>
                          <CardDescription className="text-zinc-500">
                            {p.savedBy ? "Submitted" : "Waiting for response..."}
                          </CardDescription>
                        </CardHeader>
                        {p.savedBy && (
                          <CardContent>
                            <p className="font-medium text-zinc-200">Saved by: <span className="text-orange-500">{p.savedBy}</span></p>
                            <p className="text-zinc-400 mt-2 italic">&quot;{p.reason}&quot;</p>
                          </CardContent>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Player View
  const currentPlayer = gameState.players.find((p) => p.name === name);
  const otherPlayers = gameState.players.filter((p) => p.name !== name);

  if (!currentPlayer) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen space-y-4 bg-black text-zinc-100">
        <p className="text-xl text-orange-500">You were disconnected or the game was reset.</p>
        <Button onClick={() => {
          setJoined(false);
          sessionStorage.removeItem("playerName");
          sessionStorage.removeItem("sessionId");
        }} className="bg-orange-600 hover:bg-orange-700 text-white">Return to Login</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-orange-950/30 via-zinc-950 to-black p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-orange-500">Welcome, {name}</h1>
        </div>

        {gameState.status === "waiting" && (
          <Card className="bg-zinc-900/80 border-orange-900/50 backdrop-blur-sm text-zinc-100 shadow-[0_0_20px_rgba(234,88,12,0.05)]">
            <CardHeader>
              <CardTitle className="text-orange-400">Waiting for Admin to start...</CardTitle>
              <CardDescription className="text-zinc-400">
                Other players in the lobby: {otherPlayers.length}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="list-disc pl-5 text-zinc-300">
                {otherPlayers.map((p) => (
                  <li key={p.id}>{p.name}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {gameState.status === "playing" && !currentPlayer.savedBy && (
          <Card className="bg-zinc-900/80 border-orange-900/50 backdrop-blur-sm text-zinc-100 shadow-[0_0_30px_rgba(234,88,12,0.15)]">
            <CardHeader>
              <CardTitle className="text-2xl text-orange-500">The Office is on Fire! 🔥</CardTitle>
              <CardDescription className="text-zinc-400 text-base">
                Smoke is filling the room. Who saves you first, and why?
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitChoice} className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-zinc-300">Select who saves you:</Label>
                  <Select value={savedBy} onValueChange={(val) => setSavedBy(val || "")} required>
                    <SelectTrigger className="w-full bg-zinc-950 border-zinc-800 focus:ring-orange-500 text-zinc-100">
                      <SelectValue placeholder="Select a colleague" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800 text-zinc-100 max-h-[300px]">
                      {PREDEFINED_NAMES.filter(n => n !== name).map((n) => (
                        <SelectItem key={n} value={n} className="focus:bg-orange-900 focus:text-orange-400 hover:bg-orange-900 hover:text-orange-400 data-[highlighted]:bg-orange-900 data-[highlighted]:text-orange-400">{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="mt-4">
                    <Label htmlFor="customName" className="text-xs text-zinc-400">Or enter a name manually (if not in list):</Label>
                    <Input
                      id="customName"
                      value={savedBy}
                      onChange={(e) => setSavedBy(e.target.value)}
                      placeholder="Someone else..."
                      className="mt-1 bg-zinc-950 border-zinc-800 focus-visible:ring-orange-500 text-zinc-100"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason" className="text-zinc-300">Why did they save you?</Label>
                  <Textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Because I always bring donuts on Fridays..."
                    required
                    rows={4}
                    className="bg-zinc-950 border-zinc-800 focus-visible:ring-orange-500 text-zinc-100 placeholder:text-zinc-600"
                  />
                </div>

                <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-white" disabled={!savedBy || !reason}>
                  Submit Answer
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {(gameState.status === "finished" || currentPlayer.savedBy) && (
          <Card className="bg-zinc-900/80 border-orange-900/50 backdrop-blur-sm text-zinc-100 shadow-[0_0_20px_rgba(234,88,12,0.05)]">
            <CardHeader>
              <CardTitle className="text-orange-400">Answer Submitted! ✅</CardTitle>
              <CardDescription className="text-zinc-400">
                Waiting for others to finish. The admin will reveal the results!
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-zinc-950/50 border border-orange-900/30 rounded-lg">
                <p className="font-medium text-zinc-200">You were saved by: <span className="text-orange-500">{currentPlayer.savedBy}</span></p>
                <p className="text-zinc-400 mt-2 italic">&quot;{currentPlayer.reason}&quot;</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
