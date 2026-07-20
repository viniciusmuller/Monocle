import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { WebsocketService } from 'src/app/services/websocket.service';
import { ItemAssetInfo, Player } from 'src/app/types/models';

export interface GiftItemsDialogData {
  player: Player;
}

@Component({
  standalone: false,
  selector: 'app-gift-items-dialog',
  templateUrl: './gift-items-dialog.component.html',
  styleUrls: ['./gift-items-dialog.component.scss']
})
export class GiftItemsDialogComponent implements OnInit {
  itemId: number = 0;
  amount: number = 1;
  allItems: ItemAssetInfo[] = [];
  filteredItems: ItemAssetInfo[] = [];
  searchText: string = '';
  selectedItem: ItemAssetInfo | null = null;
  loading: boolean = true;

  constructor(
    public dialogRef: MatDialogRef<GiftItemsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: GiftItemsDialogData,
    private websocketService: WebsocketService
  ) { }

  ngOnInit(): void {
    // Subscribe to items response
    this.websocketService.onGetAllItems.subscribe((items: ItemAssetInfo[]) => {
      this.allItems = items;
      this.filteredItems = items;
      this.loading = false;
    });

    // Request all items from server
    this.websocketService.getAllItems();
  }

  filterItems(): void {
    const search = this.searchText.toLowerCase().trim();
    if (!search) {
      this.filteredItems = this.allItems;
    } else {
      this.filteredItems = this.allItems.filter(item =>
        item.name.toLowerCase().includes(search) ||
        item.friendlyName?.toLowerCase().includes(search) ||
        item.type.toLowerCase().includes(search) ||
        item.id.toString().includes(search)
      );
    }
  }

  selectItem(item: ItemAssetInfo): void {
    this.selectedItem = item;
    this.itemId = item.id;
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  giveItem(): void {
    if (this.itemId > 0 && this.amount > 0) {
      this.websocketService.givePlayerItem(this.data.player.id, this.itemId, this.amount);
      this.dialogRef.close();
    }
  }
}
