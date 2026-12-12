from datetime import date, datetime, timezone, timedelta
from collections import Counter
from typing import Literal
from uuid import uuid4
from urllib.parse import urlsplit, parse_qsl
from pydantic import BaseModel, Field, HttpUrl, model_validator

METHODS = {"Cold":100, "Easy Apply":110, "Recruiter":140, "Direct":175, "Referral":225, "Networking":275}
STAGES = {"Saved":0,"Applied":0,"Screening":150,"Interview":300,"Final interview":500,
          "Offer":1000,"Accepted":2500,"Rejected":0,"Withdrawn":0,"Ghosted":0,"Position closed":0}

def now():
    return datetime.now(timezone.utc).isoformat()

def key(url):
    u = urlsplit(str(url))
    return (u.hostname, u.path.rstrip('/'), sorted((k,v) for k,v in parse_qsl(u.query)
            if not k.lower().startswith('utm_') and k not in ('gclid','fbclid')))

class Event(BaseModel):
    stage: str
    day: date

class Job(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid4()),pattern=r'^[a-zA-Z0-9-]{1,64}$')
    url: HttpUrl
    company: str = Field(min_length=1,max_length=300)
    title: str = Field(min_length=1,max_length=400)
    location: str = ''
    source: str = ''
    salary: str = ''
    workplace: str = ''
    contact: str = ''
    notes: str = ''
    description: str = ''
    entered: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    applied: date | None = None
    response: date | None = None
    method: str = 'Cold'
    history: list[Event] = []
    closed: bool = False
    deleted: bool = False

    @model_validator(mode='after')
    def validate_job(self):
        if self.url.username or self.url.password or not self.company.strip() or not self.title.strip():
            raise ValueError("Check company, job title and URL")
        if self.method not in METHODS or self.entered.tzinfo is None:
            raise ValueError("Invalid method or timestamp")
        if self.response and (not self.applied or self.response < self.applied):
            raise ValueError("Response must follow submission")
        previous = self.applied
        for event in self.history:
            if not previous or event.stage not in STAGES or event.stage=='Saved' or event.day < previous:
                raise ValueError("Check the stage timeline and submission date")
            previous = event.day
        return self

    def xp(self):
        if self.deleted or not self.applied:
            return 0
        return METHODS[self.method] + sum(STAGES[s] for s in {e.stage for e in self.history})

    def stage(self):
        if not self.applied:
            return 'Unavailable' if self.closed else 'Saved'
        return self.history[-1].stage if self.history else 'Applied'

    def view(self):
        return dict(self.model_dump(mode='json'), xp=self.xp(),stage=self.stage())

class Settings(BaseModel):
    daily: int = Field(default=5,ge=1,le=999)
    weekly: int = Field(default=25,ge=1,le=9999)
    light: bool = False
    sound: bool = False
    portrait: str = Field(default='',max_length=3500000,pattern=r'^(data:image/webp;base64,[a-zA-Z0-9+/=]+)?$')
    cycles: int = Field(default=0,ge=0,le=100)

def threshold(level,p=0):
    n = level-1
    num = (100*n*9702 + 161850*n*(n-1))*6**p
    den = 9702*5**p
    return (num+den//2)//den

RANKS = (
    (1, 9, 'Warrior'), (10, 18, 'Elite'), (19, 30, 'Master'),
    (31, 45, 'Grandmaster'), (46, 60, 'Epic'), (61, 75, 'Legend'),
    (76, 81, 'Mythic'), (82, 87, 'Mythical Honor'),
    (88, 99, 'Mythical Glory'), (100, 100, 'Mythical Immortal'),
)


def recent_xp(entries, today, zone):
    """Net XP across 28 complete local dates, including inactive days."""
    start = today - timedelta(days=28)
    enough = False
    net = 0
    for recorded, delta in entries:
        instant = datetime.fromisoformat(recorded)
        if instant.tzinfo is None:
            instant = instant.replace(tzinfo=timezone.utc)
        day = instant.astimezone(zone).date()
        enough |= day <= start
        if start <= day < today:
            net += delta
    return net if enough and net > 0 else None


def roadmap(balance, cycle, earned=None):
    result = []
    for start, end, name in RANKS:
        target = threshold(start, cycle)
        remaining = max(0, target - balance)
        passed = end < 100 and balance >= threshold(end + 1, cycle)
        result.append(dict(
            name=name, start=start, end=end, target=target, remaining=remaining,
            status='completed' if passed else 'locked' if remaining else 'current',
            days=(remaining * 28 + earned - 1) // earned if earned and remaining else None,
            divisions=[dict(label=rank(i), level=i, target=threshold(i, cycle))
                       for i in range(start, end + 1, 3 if start < 76 else 1)]
        ))
    return result


def rank(level):
    for start,end,name in RANKS:
        if start<=level<=end:
            suffix = ['I','II','III','IV','V'][(end-level)//3] if level<76 else f'{(level-76)*100//24} ★'
            return name+' '+suffix

def player(jobs,settings,today,earned=None):
    live = [j for j in jobs if not j.deleted]
    net = sum(j.xp() for j in live)
    p, balance = 0, net
    while p<settings.cycles and balance>=threshold(100,p):
        balance -= threshold(100,p)
        p += 1
    level = max(i for i in range(1,101) if threshold(i,p)<=balance)
    days = Counter(j.applied for j in live if j.applied)
    streak = 0
    d = today if days[today] else today-timedelta(days=1)
    while days[d]:
        streak += 1
        d -= timedelta(days=1)
    week = sum(days[today-timedelta(days=i)] for i in range(today.weekday()+1))
    return dict(level=level, rank=rank(level), total=net, cycle=p, current=balance-threshold(level,p),
                balance=balance, ranks=roadmap(balance,p,earned),
                remaining=max(0,threshold(min(100,level+1),p)-balance), cap=threshold(100,p),
                nextCap=threshold(100,p+1), today=days[today],week=week,streak=streak)
