import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { GAMEPIX } from '../portal/gamepix.ts';
import './globals.css';

// GamePix wants one name for the game everywhere, and no demos: its build is simply "Mars Farming".
export const metadata: Metadata = {
  title: GAMEPIX ? 'Mars Farming' : 'Mars Farming Lite: grow food in a dome on Mars',
  description: 'Feed the first crew on Mars: sow, water and harvest 29 crops, from lettuce and potatoes to wheat, lentils and soybeans, in a glass dome greenhouse.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1b0f0a',
  // GamePix asks games in its frame not to let pinching zoom the page (the 3D view still zooms)
  ...(GAMEPIX ? { maximumScale: 1, userScalable: false } : {}),
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      {/* GamePix: touch-action none on the body, and its older -ms- name; the 3D view handles its own touch */}
      <body className="font-sans antialiased" style={{ msTouchAction: 'none', touchAction: 'none' }}>
        {children}
      </body>
    </html>
  );
}
