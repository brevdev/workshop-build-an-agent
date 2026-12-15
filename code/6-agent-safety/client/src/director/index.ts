// The director: the session, told to the 3D room as scene commands (src/scene/commands.ts). Pure
// code, with no React and no three: the room's host (Room3D) feeds its director (booth.ts) each
// session view it draws. Here, what the panels beside the room read of it.
export { approvedHosts } from './shared';
export { shortLine } from './lines';
