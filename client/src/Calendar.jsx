import { useCalendarApp, ScheduleXCalendar } from '@schedule-x/react'
import {useState,useEffect} from 'react'
import {
  createViewDay,
  createViewWeekAgenda,
  createViewMonthAgenda,
  createViewMonthGrid,
  createViewWeek,
} from '@schedule-x/calendar'
import { createCalendarControlsPlugin } from '@schedule-x/calendar-controls';
import { createEventsServicePlugin } from '@schedule-x/events-service'
import {Temporal} from 'temporal-polyfill';
import '@schedule-x/theme-default/dist/index.css';
import { fetchData } from './apiHandler';
import NewEventPopup from './NewEventPopup';
import EventPopup from './EventPopup';
import Popup from 'reactjs-popup';
 
function parseData(data){
    let collection = [];
    for(let item of data){
      console.log(item.description);
        const spliced = item.description.substring(0, item.description.length );
        console.log(spliced)
        let description = JSON.parse(spliced);
        let tmp = {
            'id': item.id,
            'start': Temporal.Instant.from(item.start.dateTime).toZonedDateTimeISO(item.start.timeZone),
            'end': Temporal.Instant.from(item.end.dateTime).toZonedDateTimeISO(item.end.timeZone),
            'title': item.summary,
            'description':description.type,
            'people': [description.client,description.worker],
            'phone': description.phone
        }
        console.log(tmp)
        collection.push(tmp);
    }
    return collection;
}

export default function CalendarApp() {
  const [eventVisible,setEventVisible] = useState(null);
  const [event,setEvent] = useState(null);
  const [newEventVisible,setNewEventVisible] = useState(null);
  const [newEvent,setNewEvent] = useState(null);
  const eventsService = useState(() => createEventsServicePlugin())[0]
  const calendarControls = useState(() => createCalendarControlsPlugin())[0];
  const calendar = useCalendarApp({
    locale: 'it-IT',
    timezone: 'Europe/Rome',
    dayBoundaries:{
        start:'07:00',
        end:'21:00',
    },
    firstDayOfWeek:2,
    views: [createViewDay(), createViewWeekAgenda(), createViewWeek(), createViewMonthGrid(), createViewMonthAgenda()],
    events: [],
    weekOptions:{
      gridHeight:720,
      nDays:5
    },
    callbacks: {
        onRangeUpdate(range) {
            console.log('new calendar range start date', range.start)
            console.log('new calendar range end date', range.end)
        },
        async fetchEvents(range) {
          console.log('fetched shit')
          try{
            const events = await fetchData('/appointments', {
                'start': range.start.epochMilliseconds,
                'end': range.end.epochMilliseconds
            })
            return parseData(events[0]);
          }catch(error){
            console.error(error);
            return [];
          } 
        },
        onEventClick(calendarEvent, e) {
          console.log('clickEvent')
          setEventVisible(true);
          setEvent(calendarEvent);
        },
        onDoubleClickDateTime(dateTime, e) {
          setNewEventVisible(true);
          console.log('clickTime')
          setNewEvent(dateTime);
        },
    },
    plugins: [eventsService,calendarControls]
  })
  useEffect(() => {
    let loading = false;
    if(!loading){
      console.log('test')
      eventsService.getAll();
    } 
      return () => {
        loading = true;
      };
  },[])
  return (
    <div>
      <ScheduleXCalendar className="calendar" calendarApp={calendar}/>
      <Popup open={eventVisible} onClose={()=>{
        setEventVisible(false)
        document.querySelectorAll('*').forEach(el => {
          el.style.overflow = 'unset';
        });
      }} modal>{
        ()=>(
          <div>
            <EventPopup closeFunction={setEventVisible} event={event} />
          </div>
        )}
      </Popup>
      <Popup open={newEventVisible} onClose={()=>{
        setNewEventVisible(false)
        document.querySelectorAll('*').forEach(el => {
          el.style.overflow = 'unset';
        });
      }} modal>{
        ()=>(
          <div>
            <NewEventPopup closeFunction={setNewEventVisible} dateTime={newEvent} />
          </div>
        )}
      </Popup>
    </div>
  )
}
