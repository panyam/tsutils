import { Nullable, Timestamp } from "../types";

/**
 * Super class of all Events.
 */
export class TEvent {
  // Globally unique ID for all events.
  private static counter = 0;
  readonly uuid = TEvent.counter++;

  /**
   * The event this event was spawned from (if any).
   */
  protected _spawnedFrom: Nullable<this> = null;

  /**
   * Name of the event.
   */
  readonly name: string;

  /**
   * Source from which this event is originating.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped by design; readers would need casts if it were unknown.
  readonly source: any;

  /**
   * Source state that is set by the source of the event only
   * *it* can use.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped by design; readers would need casts if it were unknown.
  sourceState: any = null;

  /**
   * Event specific payload.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped by design; readers would need casts if it were unknown.
  payload: any;

  /**
   * Whether the event was cancelled.
   */
  cancelled = false;

  /**
   * Timestamp of the event - optional.
   */
  timeStamp: Timestamp = -1;

  /**
   * All child events that were spawned from this Event.
   * The parent/spawnedFrom and child event references help us
   * form a call tree/trace of a events as it traverses
   * the system.
   */
  children: TEvent[] = [];

  constructor(name: string, source: unknown, payload?: unknown) {
    this.name = name;
    this.source = source;
    this.payload = payload;
  }

  get spawnedFrom(): Nullable<this> {
    return this._spawnedFrom;
  }

  protected setSpawnedFrom(msg: Nullable<this>): void {
    this._spawnedFrom = msg;
    if (msg == null) this._rootEvent = this;
    else this._rootEvent = msg.rootEvent;
  }

  spawn(name: string, source: unknown, payload?: unknown): TEvent {
    const child = new TEvent(name, source, payload);
    child.setSpawnedFrom(this);
    this.children.push(child);
    return child;
  }

  /**
   * The first/root message in the forward chain.
   */
  private _rootEvent: this;

  get rootEvent(): this {
    return this._rootEvent as this;
  }
}

export class State {
  private static counter = 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped by design; readers would need casts if it were unknown.
  stateData: any = null;
  readonly id = State.counter++;

  get name(): string {
    return this.constructor.name;
  }

  enter(data: unknown): void {
    this.stateData = data;
  }

  handle(_event: TEvent): void {
    // todo
  }
}

export type EventCallback = ((event: TEvent) => void) | ((event: TEvent) => Promise<void>);

export class EventEmitter {
  protected _eventHub: EventHub | null;
  constructor() {
    this._eventHub = new EventHub();
  }
  get eventHub(): EventHub | null {
    return this._eventHub;
  }
  set eventHub(hub: EventHub | null) {
    const oldHub = this._eventHub;
    this._eventHub = hub;
    this.eventHubChanged(oldHub);
  }
  protected eventHubChanged(_oldHub: EventHub | null): void {
    // Do nothing
    console.log("WARNING - EventHub Change Listener not implemented: ", this.constructor.name);
  }
}

export class EventHub {
  private _handlers: { [key: string]: Array<EventCallback> } = {};

  on(names: Array<string> | string, callback: EventCallback): this {
    return this._addHandler(names, this._handlers, callback);
  }

  removeOn(names: Array<string> | string, callback: EventCallback): this {
    return this._removeHandler(names, this._handlers, callback);
  }

  _ensurestrings(names: Array<string> | string): string[] {
    if (typeof names === "string") {
      names = (names as string).split(",");
    }
    return names.map(function (v) {
      return v.trim();
    });
  }

  _addHandler<T>(names: Array<string> | string, handlerlist: { [key: string]: Array<T> }, handler: T): this {
    this._ensurestrings(names).forEach(function (name) {
      handlerlist[name] = handlerlist[name] || [];
      handlerlist[name].push(handler);
    });
    return this;
  }

  _removeHandler<T>(names: Array<string> | string, handlerlist: { [key: string]: Array<T> }, handler: T): this {
    this._ensurestrings(names).forEach(function (name) {
      const evHandlers = handlerlist[name] || [];
      for (let i = 0; i < evHandlers.length; i++) {
        if (evHandlers[i] == handler) {
          evHandlers.splice(i, 1);
          break;
        }
      }
    });
    return this;
  }

  emit(name: string, source: unknown, payload?: unknown): boolean {
    const evt = new TEvent(name, source, payload);
    if (this._inBatchMode) {
      this._events.push(evt);
      return true;
    } else {
      return this.dispatchEvent(evt);
    }
  }

  dispatchEvent(event: TEvent): boolean {
    const evtCallbacks = this._handlers[event.name] || [];
    for (const callback of evtCallbacks) {
      callback(event);
      if (event.cancelled) return false;
    }
    return true;
  }

  // Support for transactional/batch event handling, where
  // the user can allow a bunch of events to first collect
  // before triggering a batch dispatch
  public static BATCH_EVENTS = "BatchEvents";
  protected _events: TEvent[] = [];
  protected _inBatchMode = false;
  startBatchMode(): this {
    if (!this._inBatchMode) {
      this._inBatchMode = true;
    }
    return this;
  }

  cancelBatch(): void {
    this._inBatchMode = false;
    this._events = [];
  }

  commitBatch(): void {
    this._inBatchMode = false;
    this.emit(EventHub.BATCH_EVENTS, this, this._events);
    this._events = [];
  }
}

/**
 * StateMachines allow declarative and stateful chaining of events.
 */
export class StateMachine {
  private _states: { [key: string]: State } = {};
  private _rootState: Nullable<State> = null;
  private _currentState: Nullable<State> = null;
  constructor() {
    this._states = {};
    this._rootState = null;
    this._currentState = null;
  }

  /**
   * The starting/root state of the machine.
   *
   * @param {String} name  Name of the default/root state.
   */
  set rootState(name: string) {
    this._rootState = this.getState(name);
    if (this._currentState == null) {
      this._currentState = this._rootState;
    }
  }

  /**
   * Exits the current state (if any) and enters a new state.
   *
   * @param {String}   state   Name of the new state to enter.
   * @param {Object}   data    State specific data for the state handler to use for the new state.
   */
  enter(state: string, data: unknown = null): void {
    if (state == "") {
      this._currentState = this._rootState;
    } else {
      this._currentState = this.getState(state);
    }
    if (this._currentState != null) {
      this._currentState.enter(data);
    }
  }

  /**
   * Get the state by name.
   *
   * @param {String} name  Name of the state being queried.
   * @returns {State} State object associated with the name.
   */
  getState(name: string): State {
    if (!(name in this._states)) {
      throw Error("State '" + name + "' not yet registered.");
    }
    return this._states[name];
  }

  /**
   * Register a new state in the state machine.
   *
   * @param {State} state  State being registered.  If another State with
   * the same name exists, then a {DuplicateError} is thrown.
   * @param {Bool} isRoot  Whether the new state is a root state.
   */
  registerState(state: State, isRoot = false): void {
    const name = state.name;
    if (name in this._states) {
      throw Error("State '" + name + "' already registered.");
    }
    this._states[name] = state;
    if (isRoot || false) {
      this.rootState = state.name;
    }
  }

  /**
   * Handles an event from the current state in the state machine possibly resulting in a state transition.
   *
   * @param {Object} name    Type of event being sent.
   * @param {EventSource} source  The source generating the event.
   * @param {Object} data    The event specific data.
   */
  handle(event: TEvent): void {
    if (this._currentState == null) return;

    const nextState: unknown = this._currentState.handle(event);
    if (nextState != null) {
      if (nextState == "") {
        if (this._rootState != null) {
          this.enter(this._rootState.name);
        } else {
          throw new Error("Root state has not been set");
        }
      } else {
        this.enter(String(nextState));
      }
    }
  }
}
