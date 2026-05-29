import {
    Column,
    CreateDateColumn,
    Entity,
    JoinTable,
    ManyToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { PlanIncludedItem } from "./plan-included-item.entity";

@Entity("plan")
export class Plan {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("decimal", { name: "amount", precision: 10, scale: 2 })
    amount: number;

    @ManyToMany(() => PlanIncludedItem)
    @JoinTable({
        name: "plan_included_items",
        joinColumn: { name: "plan_id", referencedColumnName: "id" },
        inverseJoinColumn: { name: "plan_included_item_id", referencedColumnName: "id" },
    })
    included_items: PlanIncludedItem[];

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
