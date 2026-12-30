/** Messages exchanged between the browser and the test server. */

export interface SessionResponse {
  id: string;
}

/** What the server knows about a visitor, and where it says it is. */
export interface InfoResponse {
  /** The address the server sees. A private one when both run on one computer. */
  ip: string;
  family: 'IPv4' | 'IPv6';
  location?: { city: string; latitude: number; longitude: number };
}

export interface UploadStats {
  /** Bytes the server has received in this session. */
  bytes: number;
  /** Server clock in ms. Only differences between samples mean anything. */
  t: number;
}

export interface SdpMessage {
  sdp: string;
}

/** The unreliable channel that carries numbered packets. */
export const LOSS_CHANNEL = 'loss';
/** The reliable channel that carries the messages below. */
export const CONTROL_CHANNEL = 'control';

export type ControlFromClient = { type: 'start' } | { type: 'done' };

export type ControlFromServer = {
  type: 'report';
  /** Distinct packets the server received from the browser. */
  received: number;
  /** Packets that should have arrived by then. See PacketCounter. */
  expected: number;
};

export type ServerErrorCode = 'busy' | 'unknown-session' | 'bad-request' | 'data-cap' | 'not-found';
