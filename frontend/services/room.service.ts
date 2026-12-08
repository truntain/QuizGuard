import { apiGet, apiPost, apiPut } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';
import type {
  CloseRoomResponse,
  CreateRoomPayload,
  ExtendRoomResponse,
  RoomListItem,
} from '@/types/room';

export const roomService = {
  async listRooms(): Promise<RoomListItem[]> {
    return apiGet<RoomListItem[]>(ENDPOINTS.rooms.list);
  },

  async getRoom(id: number): Promise<RoomListItem> {
    return apiGet<RoomListItem>(ENDPOINTS.rooms.byId(id));
  },

  async createRoom(payload: CreateRoomPayload): Promise<RoomListItem> {
    return apiPost<RoomListItem>(ENDPOINTS.rooms.list, payload);
  },

  async updateRoom(
    id: number,
    payload: Partial<CreateRoomPayload>,
  ): Promise<RoomListItem> {
    return apiPut<RoomListItem>(ENDPOINTS.rooms.byId(id), payload);
  },

  async openRoom(id: number): Promise<RoomListItem> {
    return apiPost<RoomListItem>(ENDPOINTS.rooms.open(id));
  },

  async closeRoom(id: number): Promise<CloseRoomResponse> {
    return apiPost<CloseRoomResponse>(ENDPOINTS.rooms.close(id));
  },

  async extendRoom(
    id: number,
    extraMinutes: number,
  ): Promise<ExtendRoomResponse> {
    return apiPost<ExtendRoomResponse>(ENDPOINTS.rooms.extend(id), {
      extraMinutes,
    });
  },

  async publishRoom(id: number): Promise<RoomListItem> {
    return apiPost<RoomListItem>(ENDPOINTS.rooms.publish(id));
  },
};
