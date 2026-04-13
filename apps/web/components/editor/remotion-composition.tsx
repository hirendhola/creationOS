'use client'

import React from 'react'
import { AbsoluteFill, Sequence, Video, Audio, Img } from 'remotion'
import type { CompositionState } from '@/stores/editor.store'

interface RemotionCompositionProps {
  composition: CompositionState | null
}

export const RemotionComposition: React.FC<RemotionCompositionProps> = ({ composition }) => {
  if (!composition) {
    return (
      <AbsoluteFill style={{ backgroundColor: 'black', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: 'rgba(255, 255, 255, 0.2)', fontSize: '14px', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          No Composition
        </span>
      </AbsoluteFill>
    )
  }

  const { fps, tracks } = composition

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {tracks.map((track) => (
        <React.Fragment key={track.id}>
          {track.clips.map((clip) => {
            // Remotion measures in frames, our store measures in ms
            const startFrame = Math.round((clip.startMs / 1000) * fps)
            const durationInFrames = Math.round((clip.durationMs / 1000) * fps) || 1

            return (
              <Sequence
                key={clip.id}
                from={startFrame}
                durationInFrames={durationInFrames}
                name={clip.label}
              >
                <AbsoluteFill>
                  {track.type === 'video' && clip.assetUrl && (
                    <Video src={clip.assetUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                  {track.type === 'audio' && clip.assetUrl && (
                    <Audio src={clip.assetUrl} />
                  )}
                  {track.type === 'text' && clip.content && (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '48px',
                        fontWeight: 'bold',
                        textAlign: 'center',
                        textShadow: '0px 4px 16px rgba(0,0,0,0.8)',
                        ...(clip.style || {}),
                      }}
                    >
                      {clip.content}
                    </div>
                  )}
                  {!clip.assetUrl && !clip.content && (
                    <div style={{ width: '100%', height: '100%', backgroundColor: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                       <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontFamily: 'monospace' }}>Offline Canvas</span>
                    </div>
                  )}
                </AbsoluteFill>
              </Sequence>
            )
          })}
        </React.Fragment>
      ))}
    </AbsoluteFill>
  )
}
