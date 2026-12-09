import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowUpRight, Pencil, Eye } from 'lucide-react';
import StatusBadge from './ui/StatusBadge';
import { resolveAssetUrl } from '../services/api';

export default function EventCard({ event }) {
  const formattedDate = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'TBD';

  const bannerSrc = resolveAssetUrl(event.bannerUrl);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/90 shadow-card hover:shadow-elevated transition-all duration-200 overflow-hidden flex flex-col">
      <div className="relative h-40 bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 overflow-hidden">
        {bannerSrc ? (
          <img
            src={bannerSrc}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/90 px-4 text-center">
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold bg-white/15 px-2.5 py-1 rounded-full">
                {event.category}
              </span>
              <p className="mt-2 font-bold text-lg line-clamp-1">{event.title}</p>
            </div>
          </div>
        )}
        <div className="absolute top-3 right-3">
          <StatusBadge status={event.status} />
        </div>
        <div className="absolute top-3 left-3">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-900/70 text-white backdrop-blur-sm capitalize">
            {event.mode}
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 line-clamp-1">{event.title}</h3>
        </div>
        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{event.description}</p>

        <div className="mt-4 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {formattedDate} &bull; {event.startTime}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-medium text-slate-800">
              {event.registrationCount || 0} registered
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
          <Link
            to={`/dashboard/events/${event._id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            View Details
          </Link>
          <Link
            to={`/dashboard/events/${event._id}?tab=details`}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit Event
          </Link>
          {event.status === 'published' && (
            <Link
              to={`/event/${event.slug}`}
              target="_blank"
              title="Open Public Page"
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
