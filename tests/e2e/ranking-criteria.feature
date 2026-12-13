Feature: Ranking criteria page
  In order to read leaderboard positions correctly
  As a platform user
  I want to see how scores are calculated and how ties are broken

  Scenario: A visitor reads the ranking rules from the footer
    Given I am a visitor
    When I visit "/"
    And I open "Ranking criteria" from the footer
    Then I should see the heading "Ranking criteria"
    And the section "What counts" should say:
      | Only official tests that are currently published count |
      | Custom tests                                           |
      | Previews                                               |
      | Validation runs                                        |
      | Attempts by administrators                             |
      | Retakes of an official test                            |
    And the subject example should add 75, 90 and 80 to a total of 245
    And the section "How scores add up" should say:
      | only your first submitted attempt counts           |
      | a retake never changes your leaderboard score      |
      | The global total is the sum of your subject totals |
      | without normalising                                |
    And the tie-breakers should be, in order:
      | Fewer counted attempts                             |
      | Less cumulative time spent on those first attempts |
      | the same position is shared                        |
    And I should see the last updated date

  Scenario: The ranking criteria page fits on a phone
    Given I use a phone screen
    When I visit "/ranking-criteria"
    Then the page should not scroll horizontally
