import { io } from "socket.io-client";

const socket = io(
  import.meta.env.PROD
    ? "https://live-poll-app-backend.onrender.com"
    : "http://localhost:3001",
  {
    transports: ["websocket"],
  }
);

export default socket;
