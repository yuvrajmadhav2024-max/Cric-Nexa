package com.cricnexa.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverter
import androidx.room.TypeConverters
import com.cricnexa.app.data.model.AppSettingsEntity
import com.cricnexa.app.data.model.DeliveryEntity
import com.cricnexa.app.data.model.ExtraType
import com.cricnexa.app.data.model.KnockoutStage
import com.cricnexa.app.data.model.MatchEntity
import com.cricnexa.app.data.model.MatchFormat
import com.cricnexa.app.data.model.MatchStatus
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.PlayerRole
import com.cricnexa.app.data.model.SyncQueueEntity
import com.cricnexa.app.data.model.TeamEntity
import com.cricnexa.app.data.model.TournamentEntity
import com.cricnexa.app.data.model.TournamentStatus
import com.cricnexa.app.data.model.UserAccountEntity
import com.cricnexa.app.data.model.UserRole
import com.cricnexa.app.data.model.WicketType

class CricNexaConverters {
    @TypeConverter fun fromUserRole(v: UserRole): String = v.name
    @TypeConverter fun toUserRole(v: String): UserRole = UserRole.valueOf(v)

    @TypeConverter fun fromPlayerRole(v: PlayerRole): String = v.name
    @TypeConverter fun toPlayerRole(v: String): PlayerRole = PlayerRole.valueOf(v)

    @TypeConverter fun fromMatchFormat(v: MatchFormat): String = v.name
    @TypeConverter fun toMatchFormat(v: String): MatchFormat = MatchFormat.valueOf(v)

    @TypeConverter fun fromMatchStatus(v: MatchStatus): String = v.name
    @TypeConverter fun toMatchStatus(v: String): MatchStatus = MatchStatus.valueOf(v)

    @TypeConverter fun fromKnockoutStage(v: KnockoutStage): String = v.name
    @TypeConverter fun toKnockoutStage(v: String): KnockoutStage = KnockoutStage.valueOf(v)

    @TypeConverter fun fromExtraType(v: ExtraType): String = v.name
    @TypeConverter fun toExtraType(v: String): ExtraType = ExtraType.valueOf(v)

    @TypeConverter fun fromWicketType(v: WicketType): String = v.name
    @TypeConverter fun toWicketType(v: String): WicketType = WicketType.valueOf(v)

    @TypeConverter fun fromTournamentStatus(v: TournamentStatus): String = v.name
    @TypeConverter fun toTournamentStatus(v: String): TournamentStatus = TournamentStatus.valueOf(v)
}

@Database(
    entities = [
        TeamEntity::class,
        PlayerEntity::class,
        MatchEntity::class,
        DeliveryEntity::class,
        TournamentEntity::class,
        UserAccountEntity::class,
        SyncQueueEntity::class,
        AppSettingsEntity::class
    ],
    version = 1,
    exportSchema = false
)
@TypeConverters(CricNexaConverters::class)
abstract class CricNexaDatabase : RoomDatabase() {
    abstract fun dao(): CricNexaDao

    companion object {
        @Volatile
        private var INSTANCE: CricNexaDatabase? = null

        fun getInstance(context: Context): CricNexaDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    CricNexaDatabase::class.java,
                    "cricnexa_db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
