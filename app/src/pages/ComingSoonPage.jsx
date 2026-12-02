import React from 'react';
import '../styles/layout.css';

function ClockIcon() {
    return (
        <svg className="coming-soon-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx={12} cy={12} r={10} />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    );
}

/**
 * @param {{ title: string }} props
 */
export default function ComingSoonPage({ title }) {
    return (
        <div className="page">
            <div className="page-header">
                <h1 className="page-title">{title}</h1>
            </div>
            <div className="coming-soon">
                <ClockIcon />
                <p className="coming-soon-title">Yakında</p>
                <p className="coming-soon-desc">Bu sayfa henüz geliştirme aşamasındadır.</p>
            </div>
        </div>
    );
}