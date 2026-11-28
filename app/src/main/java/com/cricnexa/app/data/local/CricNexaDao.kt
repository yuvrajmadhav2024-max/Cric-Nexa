package com.cricnexa.app.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import com.cricnexa.app.data.model.AppSettingsEntity
import com.cricnexa.app.data.model.DeliveryEntity
import com.cricnexa.app.data.model.MatchEntity
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.SyncQueueEntity
import com.cricnexa.app.data.model.TeamEntity
import com.cricnexa.app.data.model.TournamentEntity
import com.cricnexa.app.data.model.UserAccountEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface CricNexaDao {
    @Query("SELECT * FROM teams ORDER BY name ASC")
    fun observeTeams(): Flow<List<TeamEntity>>

    @Query("SELECT * FROM players ORDER BY name ASC")
    fun observePlayers(): Flow<List<PlayerEntity>>

    @Query("SELECT * FROM matches ORDER BY date DESC")
    fun observeMatches(): Flow<List<MatchEntity>>

    @Query("SELECT * FROM deliveries ORDER BY matchId ASC, inningsNumber ASC, sequence ASC")
    fun observeAllDeliveries(): Flow<List<DeliveryEntity>>

    @Query("SELECT * FROM tournaments ORDER BY startDate DESC")
    fun observeTournaments(): Flow<List<TournamentEntity>>

    @Query("SELECT * FROM user_accounts ORDER BY createdAt ASC")
    fun observeUsers(): Flow<List<UserAccountEntity>>

    @Query("SELECT * FROM sync_queue WHERE synced = 0 ORDER BY createdAt DESC")
    fun observePendingSyncs(): Flow<List<SyncQueueEntity>>

    @Query("SELECT * FROM app_settings WHERE id = 1")
    fun observeSettings(): Flow<AppSettingsEntity?>

    @Query("SELECT COUNT(*) FROM teams")
    suspend fun countTeams(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTeams(teams: List<TeamEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTeam(team: TeamEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertPlayers(players: List<PlayerEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertPlayer(player: PlayerEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMatches(matches: List<MatchEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMatch(match: MatchEntity)

    @Update
    suspend fun updateMatch(match: MatchEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDeliveries(deliveries: List<DeliveryEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDelivery(delivery: DeliveryEntity)

    @Update
    suspend fun updateDelivery(delivery: DeliveryEntity)

    @Query("DELETE FROM deliveries WHERE id = :deliveryId")
    suspend fun deleteDeliveryById(deliveryId: String)

    @Query("SELECT * FROM deliveries WHERE matchId = :matchId AND inningsNumber = :inningsNumber ORDER BY sequence DESC LIMIT 1")
    suspend fun getLastDelivery(matchId: String, inningsNumber: Int): DeliveryEntity?

    @Query("SELECT * FROM deliveries WHERE matchId = :matchId ORDER BY inningsNumber ASC, sequence ASC")
    suspend fun getDeliveriesForMatch(matchId: String): List<DeliveryEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTournaments(tournaments: List<TournamentEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTournament(tournament: TournamentEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertUsers(users: List<UserAccountEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertUser(user: UserAccountEntity)

    @Query("UPDATE user_accounts SET isActiveSession = (id = :userId)")
    suspend fun setActiveUser(userId: String)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSyncItem(item: SyncQueueEntity)

    @Query("UPDATE sync_queue SET synced = 1")
    suspend fun markAllSyncItemsSynced()

    @Query("UPDATE deliveries SET synced = 1")
    suspend fun markAllDeliveriesSynced()

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveSettings(settings: AppSettingsEntity)

    @Query("DELETE FROM players WHERE id = :id")
    suspend fun deletePlayer(id: String)

    @Query("DELETE FROM matches WHERE id = :id")
    suspend fun deleteMatch(id: String)

    @Query("DELETE FROM deliveries WHERE matchId = :matchId")
    suspend fun deleteDeliveriesForMatch(matchId: String)

    @Transaction
    suspend fun markAllSynced() {
        markAllSyncItemsSynced()
        markAllDeliveriesSynced()
    }
}
